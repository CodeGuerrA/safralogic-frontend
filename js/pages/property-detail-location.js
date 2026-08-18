// SafraLogic - Localização da Propriedade (pino no mapa)
// Depende de: window.PropertyDetail (property-detail.js), Leaflet (L global)

(function() {
    'use strict';

    var PD = window.PropertyDetail;

    // Centroides aproximados por UF — usados SOMENTE como câmera inicial do
    // mapa quando a fazenda ainda não tem coordenada própria. Nunca são
    // salvos como localização: só o pino movido pelo usuário é persistido.
    var UF_CENTROIDS = {
        AC: [-9.0238, -70.8120], AL: [-9.5713, -36.7820], AP: [1.4148, -51.7754],
        AM: [-3.4168, -65.8561], BA: [-12.5797, -41.7007], CE: [-5.4984, -39.3206],
        DF: [-15.7998, -47.8645], ES: [-19.1834, -40.3089], GO: [-15.8270, -49.8362],
        MA: [-4.9609, -45.2744], MT: [-12.6819, -56.9211], MS: [-20.7722, -54.7852],
        MG: [-18.5122, -44.5550], PA: [-3.9014, -52.4788], PB: [-7.2400, -36.7820],
        PR: [-24.8932, -51.4386], PE: [-8.8137, -36.9541], PI: [-7.7183, -42.7289],
        RJ: [-22.2469, -42.5165], RN: [-5.4026, -36.9541], RS: [-30.0346, -51.2177],
        RO: [-10.9472, -62.8182], RR: [1.9981, -61.3300], SC: [-27.2423, -50.2189],
        SP: [-22.1900, -48.7900], SE: [-10.5741, -37.3857], TO: [-10.1753, -48.2982]
    };
    var DEFAULT_CENTER = [-14.2350, -51.9253]; // centro geográfico aproximado do Brasil
    var ZOOM_STATE = 6;
    var ZOOM_COUNTRY = 4;
    // z17+ é o zoom em que o estilo padrão do OSM passa a desenhar rótulo de
    // POI/prédio (nome de local) — em z13 (zoom de bairro) o mapa centraliza
    // certo mas o nome do lugar simplesmente não é desenhado, não é bug de
    // posição. 18 dá folga confortável dentro da faixa "todos os POIs".
    var ZOOM_PRECISE = 18;

    var map = null;
    var marker = null;
    var previewMap = null;

    // ===== HELPERS =====

    function resolveInitialCenter(property) {
        if (property && property.latitude != null && property.longitude != null) {
            return { center: [property.latitude, property.longitude], zoom: ZOOM_PRECISE, hasLocation: true };
        }
        var uf = property && (property.state || property.region);
        if (uf && UF_CENTROIDS[uf.toUpperCase()]) {
            return { center: UF_CENTROIDS[uf.toUpperCase()], zoom: ZOOM_STATE, hasLocation: false };
        }
        return { center: DEFAULT_CENTER, zoom: ZOOM_COUNTRY, hasLocation: false };
    }

    // Basemap OpenStreetMap padrão. Testamos CARTO Voyager (visual mais
    // suave) mas o acesso ao basemaps.cartocdn.com é restrito a clientes
    // enterprise/non-profit — não é gratuito para uso comercial, confirmado
    // em CartoDB/basemap-styles/LICENSE.md. O tile.openstreetmap.org é o
    // único provedor genuinamente sem chave e sem contrato comercial; o
    // próprio OSM só pede que tráfego pesado migre para self-host ou um
    // provedor pago no futuro — não é um bloqueio agora.
    function addTileLayer(targetMap) {
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19
        }).addTo(targetMap);
    }

    function syncInputsFromLatLng(latlng) {
        document.getElementById('locationLatitude').value = latlng.lat.toFixed(6);
        document.getElementById('locationLongitude').value = latlng.lng.toFixed(6);
    }

    // Move o pino existente ou cria um novo; sempre reflete nos inputs
    // numéricos, que são o caminho de teclado equivalente ao arraste (SC 2.1.1).
    function placeMarker(latlng) {
        if (marker) {
            marker.setLatLng(latlng);
        } else {
            marker = L.marker(latlng, { draggable: true }).addTo(map);
            marker.on('dragend', function() {
                syncInputsFromLatLng(marker.getLatLng());
            });
        }
        syncInputsFromLatLng(latlng);
    }

    // ===== MAPA INTERATIVO (MODAL) =====

    function initInteractiveMapOnce() {
        if (map) return;
        map = L.map('locationPickerMap');
        addTileLayer(map);
        map.on('click', function(e) {
            placeMarker(e.latlng);
        });
    }

    function openLocationModal() {
        var property = PD.getProperty();
        initInteractiveMapOnce();

        var resolved = resolveInitialCenter(property);
        map.setView(resolved.center, resolved.zoom);

        if (resolved.hasLocation) {
            // Fazenda já localizada: mostra a coordenada salva, nunca a
            // posição atual do dispositivo (editar de outro lugar não pode
            // sobrescrever silenciosamente o pino já confirmado).
            placeMarker(L.latLng(resolved.center[0], resolved.center[1]));
            return;
        }

        if (marker) {
            // Reabrindo sem coordenada salva (ex.: modal fechado sem salvar
            // numa sessão anterior): remove o pino solto da tentativa passada.
            map.removeLayer(marker);
            marker = null;
            document.getElementById('locationLatitude').value = '';
            document.getElementById('locationLongitude').value = '';
        }

        tryUseCurrentPosition();
    }

    // Sem coordenada salva: tenta a posição atual do dispositivo antes do
    // centróide da UF, para quem abre o mapa já em campo. Só posiciona o
    // pino — "Salvar Localização" continua exigindo clique explícito, o
    // mesmo princípio do backend de nunca aceitar fonte automática como
    // definitiva sem confirmação do usuário.
    function tryUseCurrentPosition() {
        if (!navigator.geolocation) return;

        navigator.geolocation.getCurrentPosition(
            function(position) {
                // O usuário pode ter fechado o modal (ou já arrastado o
                // pino manualmente) antes do GPS responder.
                if (!map || !document.getElementById('locationModal').classList.contains('show')) return;
                var latlng = L.latLng(position.coords.latitude, position.coords.longitude);
                map.setView(latlng, ZOOM_PRECISE);
                placeMarker(latlng);
            },
            function() {
                // Permissão negada, indisponível ou timeout: mantém o
                // fallback de UF/Brasil já aplicado. Negar geolocalização é
                // escolha normal do usuário — sem notificação de erro.
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
        );
    }

    function shownLocationModal() {
        // Fix conhecido: mapa inicializado com o modal ainda escondido nasce
        // com tiles cortados/cinzas, porque o container tinha tamanho 0 no
        // momento da criação. invalidateSize() recalcula as dimensões reais.
        if (map) map.invalidateSize();
    }

    // Sincroniza inputs numéricos -> pino, para quem digita ou usa teclado
    // em vez de arrastar (arraste sozinho não é operável via teclado).
    function wireManualInputs() {
        var latInput = document.getElementById('locationLatitude');
        var lonInput = document.getElementById('locationLongitude');

        function onManualChange() {
            var lat = parseFloat(latInput.value);
            var lon = parseFloat(lonInput.value);
            if (isNaN(lat) || isNaN(lon)) return;
            if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return;
            if (!map) return;
            var latlng = L.latLng(lat, lon);
            placeMarker(latlng);
            map.panTo(latlng);
        }

        latInput.addEventListener('change', onManualChange);
        lonInput.addEventListener('change', onManualChange);
    }

    // ===== PREVIEW ESTÁTICO (CARD DA PÁGINA) =====

    function renderLocationSection(property) {
        var body = document.getElementById('locationSectionBody');
        var btnLabel = document.getElementById('openLocationModalBtnLabel');
        if (!body) return;

        if (previewMap) {
            previewMap.remove();
            previewMap = null;
        }

        if (property && property.latitude != null && property.longitude != null) {
            btnLabel.textContent = 'Editar localização';
            body.innerHTML =
                '<span class="location-status-badge">' +
                    '<i class="fas fa-circle-check" aria-hidden="true"></i>' +
                    'Localização definida' +
                '</span>' +
                '<div class="location-map-preview" id="locationPreviewMap" role="img" aria-label="Prévia da localização salva da fazenda no mapa"></div>' +
                '<div class="location-coords-text">' + property.latitude.toFixed(6) + ', ' + property.longitude.toFixed(6) + '</div>';

            // Preview é só leitura: sem drag, zoom ou controles interativos.
            previewMap = L.map('locationPreviewMap', {
                zoomControl: false,
                dragging: false,
                scrollWheelZoom: false,
                doubleClickZoom: false,
                boxZoom: false,
                keyboard: false,
                attributionControl: false
            }).setView([property.latitude, property.longitude], ZOOM_PRECISE);
            addTileLayer(previewMap);
            L.marker([property.latitude, property.longitude]).addTo(previewMap);
        } else {
            btnLabel.textContent = 'Marcar localização';
            body.innerHTML =
                '<div class="location-empty-state">' +
                    '<i class="fas fa-map-location-dot" aria-hidden="true"></i>' +
                    '<span>Esta fazenda ainda não foi localizada no mapa.</span>' +
                '</div>';
        }
    }

    // ===== SALVAR =====

    function saveLocation() {
        var latInput = document.getElementById('locationLatitude');
        var lonInput = document.getElementById('locationLongitude');
        var lat = parseFloat(latInput.value);
        var lon = parseFloat(lonInput.value);

        if (isNaN(lat) || isNaN(lon)) {
            NotificationSystem.warning('Marque um ponto no mapa ou informe latitude e longitude.', 'Localização Incompleta');
            return;
        }

        PropertyService.updateLocation(PD.propertyId, lat, lon)
            .then(function(updated) {
                NotificationSystem.success('Localização salva com sucesso!', 'Localização Atualizada');
                var modalInstance = bootstrap.Modal.getInstance(document.getElementById('locationModal'));
                if (modalInstance) modalInstance.hide();
                renderLocationSection(updated);
            })
            .catch(function(err) {
                var msg = (err && err.message) ? err.message : 'Não foi possível salvar a localização.';
                NotificationSystem.error(msg, 'Erro ao Salvar');
            });
    }

    // ===== INICIALIZAÇÃO =====

    document.getElementById('locationModal').addEventListener('show.bs.modal', openLocationModal);
    document.getElementById('locationModal').addEventListener('shown.bs.modal', shownLocationModal);
    document.getElementById('saveLocationBtn').addEventListener('click', saveLocation);
    wireManualInputs();

    // Registra no hub: property-detail.js chama isto após carregar a fazenda.
    PD.renderLocation = renderLocationSection;

})();
