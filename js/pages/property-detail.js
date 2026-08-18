// SafraLogic - Lógica da Página de Detalhes da Propriedade
// Consome dados de PropertyService e FieldService

(function() {
    'use strict';

    // Lê parâmetros da URL
    var params = new URLSearchParams(window.location.search);
    var propertyId = params.get('property') || '';
    var producerId = params.get('producer') || '';
    var producerName = params.get('producerName') || '';

    // Dados carregados (compartilhados entre funções)
    var currentProperty = null;
    var currentProducer = null;

    // ===== NAMESPACE GLOBAL =====
    // Mesmo padrao de FieldDetail (field-detail.js): expoe o estado carregado
    // para arquivos companheiros da pagina, com um slot nulo que o
    // companheiro preenche com sua propria funcao de render.
    window.PropertyDetail = {
        getProperty: function() { return currentProperty; },
        propertyId: propertyId,
        // Callback registrado por property-detail-location.js
        renderLocation: null
    };

    // ===== CARREGAMENTO DE DADOS =====

    function loadPage() {
        // Carrega propriedade, produtor e talhões
        var promises = [
            PropertyService.getById(propertyId),
            FieldService.getByProperty(propertyId)
        ];

        if (producerId) {
            if (typeof ProducerService !== 'undefined') {
                promises.push(ProducerService.getById(producerId));
            } else {
                console.warn('ProducerService não definido. Ignorando busca de produtor.');
                // Resolve com null para manter índices do Promise.all
                promises.push(Promise.resolve(null));
            }
        }

        Promise.all(promises)
        .then(function(results) {
            currentProperty = results[0];
            var fieldsResponse = results[1];
            var fields = Array.isArray(fieldsResponse) ? fieldsResponse : (fieldsResponse && fieldsResponse.content ? fieldsResponse.content : []);
            if (results[2]) {
                currentProducer = results[2];
                producerName = currentProducer.name;
            }

            // Se não veio produtorId na URL mas a propriedade tem, tenta buscar
            if (!currentProducer && currentProperty.producerId) {
                return ProducerService.getById(currentProperty.producerId).then(function(p) {
                    currentProducer = p;
                    producerName = p.name;
                    producerId = p.id;
                    renderPropertyProfile(currentProperty);
                    renderFieldsTable(currentProperty, fields);
                    setupEditModal(currentProperty);
                    setupSaveHandlers(currentProperty);
                    if (window.PropertyDetail.renderLocation) window.PropertyDetail.renderLocation(currentProperty);
                });
            }

            renderPropertyProfile(currentProperty);
            renderFieldsTable(currentProperty, fields);
            setupEditModal(currentProperty);
            setupSaveHandlers(currentProperty);
            if (window.PropertyDetail.renderLocation) window.PropertyDetail.renderLocation(currentProperty);
        })
        .catch(function(err) {
            console.error('Erro ao carregar dados:', err);
            var msg = (err && err.message) ? err.message : 'Não foi possível carregar os dados da propriedade.';
            NotificationSystem.error(msg, 'Falha no Carregamento');
        });
    }

    // ===== RENDERIZAÇÃO DO PERFIL =====

    function renderPropertyProfile(property) {
        // Define nome do produtor
        var displayedProducerName = currentProducer ? currentProducer.name : (producerName || '');

        // Breadcrumb
        document.getElementById('breadcrumbProperty').textContent = property.name;
        var producerLink = document.getElementById('breadcrumbProducerLink');
        producerLink.textContent = displayedProducerName;
        if (producerId) {
            producerLink.href = 'producer-detail.html?producer=' + producerId + '&name=' + encodeURIComponent(displayedProducerName);
        }

        // Conteúdo da página
        document.getElementById('propertyNameTitle').textContent = property.name;
        document.getElementById('propertyProducer').textContent = displayedProducerName;
        document.title = property.name + ' - SafraLogic';

        // Campos de detalhe
        var cityEl = document.getElementById('propertyCity');
        var regionEl = document.getElementById('propertyRegion');
        if (cityEl) cityEl.textContent = property.city || '—';
        if (regionEl) regionEl.textContent = property.state || property.region || '—';

        // Link de voltar
        var backLink = document.getElementById('backLink');
        if (producerId) {
            backLink.href = 'producer-detail.html?producer=' + producerId + '&name=' + encodeURIComponent(displayedProducerName);
        } else {
            backLink.href = 'farms.html'; // Fallback se não tiver produtor
        }
        document.getElementById('backLinkProducer').textContent = displayedProducerName;
    }

    // ===== RENDERIZAÇÃO DA TABELA DE TALHÕES =====

    function renderFieldsTable(property, fields) {
        var tbody = document.getElementById('fieldsTableBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        fields.forEach(function(field) {
            var row = document.createElement('tr');
            row.style.cursor = 'pointer';
            row.onclick = function() {
                navigateToField(field);
            };

            var fieldName = field.identification || field.name || '—';
            var fieldCrop = field.currentCrop || field.crop || '—';

            row.innerHTML =
                '<td>' +
                    '<div class="d-flex align-items-center gap-3">' +
                        '<div class="rounded-3 d-flex align-items-center justify-content-center" style="width: 36px; height: 36px; min-width: 36px; background-color: ' + (field.iconBg || '#DBEAFE') + '; color: ' + (field.iconColor || '#1D4ED8') + ';">' +
                            '<i class="fas fa-vector-square" style="font-size: 0.85rem;"></i>' +
                        '</div>' +
                        '<div class="fw-semibold text-dark">' + fieldName + '</div>' +
                    '</div>' +
                '</td>' +
                '<td>' + (field.area || '—') + ' ha</td>' +
                '<td class="text-muted">' + fieldCrop + '</td>' +
                '<td class="text-end">' +
                    '<i class="fas fa-chevron-right text-muted" style="font-size: 0.8rem;"></i>' +
                '</td>';
            tbody.appendChild(row);
        });

        // Aplica animação escalonada
        var rows = tbody.querySelectorAll('tr');
        for (var i = 0; i < rows.length; i++) {
            rows[i].classList.add('animate-table-row');
            rows[i].style.animationDelay = (i * 0.02) + 's';
        }

        // Contagem
        var countEl = document.getElementById('fieldsCount');
        if (countEl) {
            countEl.innerHTML = 'Exibindo <strong>' + fields.length + '</strong> de <strong>' + fields.length + '</strong> talh' + (fields.length === 1 ? 'ão' : 'ões');
        }
    }

    function formatSoil(soil) {
        var soilMap = {
            'argiloso': 'Argiloso',
            'arenoso': 'Arenoso',
            'misto': 'Misto / Franco',
            'humifero': 'Humífero',
            'calcario': 'Calcário'
        };
        return soilMap[soil] || soil || '—';
    }

    // ===== NAVEGAÇÃO PARA TALHÃO =====

    function navigateToField(field) {
        if (!currentProperty) {
            console.error('Propriedade não carregada. Impossível navegar.');
            return;
        }

        var propName = currentProperty.name || '';
        var prodName = (currentProducer && currentProducer.name) ? currentProducer.name : (producerName || '');
        var prodId = (currentProducer && currentProducer.id) ? currentProducer.id : (producerId || '');

        var fieldName = field.identification || field.name || '';
        var fieldCrop = field.currentCrop || field.crop || '';
        var fieldSoil = field.soilType || field.soil || '';

        var url = 'field-detail.html?field=' + field.id +
                  '&name=' + encodeURIComponent(fieldName) +
                  '&area=' + (field.area || '') +
                  '&propertyName=' + encodeURIComponent(propName) +
                  '&property=' + propertyId +
                  '&producerName=' + encodeURIComponent(prodName) +
                  '&producer=' + prodId;

        if (fieldCrop) url += '&crop=' + encodeURIComponent(fieldCrop);
        if (fieldSoil) url += '&soil=' + encodeURIComponent(fieldSoil);

        window.location = url;
    }

    // Expõe globalmente para chamadas onclick inline no HTML
    window.navigateToField = navigateToField;

    // ===== MODAL DE EDIÇÃO =====

    function setupEditModal(property) {
        document.getElementById('editPropertyModal').addEventListener('show.bs.modal', function() {
            document.getElementById('editPropertyName').value = property.name;
            document.getElementById('editPropertyCity').value = property.city || '';
            document.getElementById('editPropertyRegion').value = property.state || property.region || '';
        });
    }

    // ===== HANDLERS DE SAVE =====

    function setupSaveHandlers(property) {
        // Excluir Propriedade
        var deletePropertyBtn = document.getElementById('deletePropertyBtn');
        if (deletePropertyBtn) {
            deletePropertyBtn.addEventListener('click', function() {
                if (!currentProperty) return;
                NotificationSystem.confirm({
                    title: 'Excluir Fazenda',
                    message: 'Deseja realmente excluir a fazenda <strong>' + currentProperty.name + '</strong>? Esta ação excluirá todos os talhões e dados associados a ela e não pode ser desfeita.',
                    confirmText: 'Excluir',
                    confirmClass: 'btn-danger',
                    onConfirm: function() {
                        PropertyService.delete(propertyId).then(function() {
                            NotificationSystem.success('Fazenda excluída com sucesso.');
                            setTimeout(function() {
                                if (producerId) {
                                    window.location.href = 'producer-detail.html?producer=' + producerId + '&name=' + encodeURIComponent(producerName);
                                } else {
                                    window.location.href = 'farms.html';
                                }
                            }, 1000);
                        }).catch(function(err) {
                            var msg = (err && err.message) ? err.message : 'Erro ao excluir fazenda.';
                            NotificationSystem.error(msg, 'Erro');
                        });
                    }
                });
            });
        }

        // Salvar edição da propriedade
        var saveEditBtn = document.getElementById('saveEditPropertyBtn');
        if (saveEditBtn) {
            saveEditBtn.addEventListener('click', function() {
                var name = document.getElementById('editPropertyName').value.trim();
                if (!name) {
                    NotificationSystem.warning('Preencha o campo obrigatório: Nome da propriedade.', 'Campos Obrigatórios');
                    return;
                }

                var data = {
                    name: name,
                    city: document.getElementById('editPropertyCity').value.trim(),
                    state: document.getElementById('editPropertyRegion').value.trim()
                };

                PropertyService.update(propertyId, data)
                    .then(function(updated) {
                        NotificationSystem.success('Propriedade atualizada com sucesso!', 'Propriedade Atualizada');
                        var modal = bootstrap.Modal.getInstance(document.getElementById('editPropertyModal'));
                        if (modal) modal.hide();
                        currentProperty = updated;
                        renderPropertyProfile(updated);
                    })
                    .catch(function(err) {
                        var msg = (err && err.message) ? err.message : 'Não foi possível atualizar a propriedade.';
                        NotificationSystem.error(msg, 'Erro ao Atualizar');
                    });
            });
        }

        // Salvar novo talhão
        var saveFieldBtn = document.getElementById('saveFieldBtn');
        if (saveFieldBtn) {
            saveFieldBtn.addEventListener('click', function() {
                var name = document.getElementById('addFieldName').value.trim();
                if (!name) {
                    NotificationSystem.warning('Preencha o campo obrigatório: Nome do talhão.', 'Campos Obrigatórios');
                    return;
                }

                var soilValue = document.getElementById('addFieldSoil') ? document.getElementById('addFieldSoil').value : '';
                if (soilValue === 'Selecione...') soilValue = '';

                var data = {
                    identification: name,
                    area: document.getElementById('addFieldArea').value.trim() ? parseFloat(document.getElementById('addFieldArea').value.trim()) : null,
                    currentCrop: document.getElementById('addFieldCrop') ? document.getElementById('addFieldCrop').value.trim() : '',
                    soilType: soilValue
                };

                FieldService.create(propertyId, data)
                    .then(function() {
                        NotificationSystem.success('Talhão cadastrado com sucesso!', 'Talhão Cadastrado');
                        var modal = bootstrap.Modal.getInstance(document.getElementById('addFieldModal'));
                        if (modal) modal.hide();
                        // Recarrega talhões
                        FieldService.getByProperty(propertyId).then(function(fieldsResponse) {
                            var fields = Array.isArray(fieldsResponse) ? fieldsResponse : (fieldsResponse && fieldsResponse.content ? fieldsResponse.content : []);
                            renderFieldsTable(property, fields);
                        });
                    })
                    .catch(function(err) {
                        var msg = (err && err.message) ? err.message : 'Não foi possível cadastrar o talhão.';
                        NotificationSystem.error(msg, 'Erro ao Cadastrar');
                    });
            });
        }
    }

    // ===== INICIALIZAÇÃO =====
    loadPage();

})();
