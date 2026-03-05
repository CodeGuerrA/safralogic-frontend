// SafraLogic - Lógica da Página de Detalhes do Produtor
// Consome dados de ProducerService e PropertyService

(function() {
    'use strict';

    // Lê o ID do produtor a partir dos parâmetros da URL
    var params = new URLSearchParams(window.location.search);
    var producerId = params.get('producer') || '1';

    // ===== CARREGAMENTO DE DADOS =====

    /**
     * Carrega dados do produtor e suas propriedades em paralelo
     */
    function loadPage() {
        Promise.all([
            ProducerService.getById(producerId),
            PropertyService.getByProducer(producerId)
        ])
        .then(function(results) {
            var producer = results[0];
            var properties = results[1];

            renderProducerProfile(producer);
            renderPropertiesTable(producer, properties);
            setupEditModal(producer);
            setupSaveHandlers(producer);
        })
        .catch(function(err) {
            console.error('Erro ao carregar dados do produtor:', err);
            NotificationSystem.error('Não foi possível carregar os dados do produtor.', 'Falha no Carregamento');
        });
    }

    // ===== RENDERIZAÇÃO DO PERFIL =====

    function renderProducerProfile(producer) {
        document.getElementById('breadcrumbProducer').textContent = producer.name;
        document.getElementById('producerNameTitle').textContent = producer.name;
        document.getElementById('producerDoc').textContent = producer.doc;
        document.getElementById('producerEmail').textContent = producer.email;
        document.getElementById('producerPhone').textContent = producer.phone;
        document.getElementById('producerLocation').textContent = producer.location;
        document.title = producer.name + ' - SafraLogic';

        // Avatar
        var avatar = document.getElementById('producerAvatar');
        avatar.textContent = producer.initials;
        avatar.style.backgroundColor = producer.avatarBg;
        avatar.style.color = producer.avatarColor;
    }

    // ===== RENDERIZAÇÃO DA TABELA DE PROPRIEDADES =====

    function renderPropertiesTable(producer, properties) {
        var tbody = document.getElementById('propertiesTableBody');
        tbody.innerHTML = '';

        // Conta talhões de cada propriedade
        var propertyPromises = properties.map(function(prop) {
            return FieldService.getByProperty(prop.id).then(function(fields) {
                prop._fieldCount = fields.length;
                return prop;
            });
        });

        Promise.all(propertyPromises).then(function(propsWithCounts) {
            propsWithCounts.forEach(function(prop, index) {
                var fieldCount = prop._fieldCount || 0;
                var fieldLabel = fieldCount === 1 ? 'talhão' : 'talhões';

                var row = document.createElement('tr');
                row.classList.add('animate-table-row');
                row.style.animationDelay = (index * 0.02) + 's';
                
                row.style.cursor = 'pointer';
                row.onclick = function() {
                    TransitionSystem.navigate('property-detail.html?property=' + prop.id +
                        '&name=' + encodeURIComponent(prop.name) +
                        '&producer=' + producerId +
                        '&producerName=' + encodeURIComponent(producer.name));
                };
                row.innerHTML =
                    '<td>' +
                        '<div class="d-flex align-items-center gap-3">' +
                            '<div class="rounded-3 d-flex align-items-center justify-content-center" style="width: 36px; height: 36px; min-width: 36px; background-color: ' + prop.iconBg + '; color: ' + prop.iconColor + ';">' +
                                '<i class="fas fa-tractor" style="font-size: 0.85rem;"></i>' +
                            '</div>' +
                            '<div class="fw-semibold text-dark">' + prop.name + '</div>' +
                        '</div>' +
                    '</td>' +
                    '<td>' + prop.city + '</td>' +
                    '<td class="text-muted">' + prop.region + '</td>' +
                    '<td>' +
                        '<span class="fw-semibold">' + fieldCount + '</span> ' +
                        '<span class="text-muted small">' + fieldLabel + '</span>' +
                    '</td>' +
                    '<td class="text-end">' +
                        '<i class="fas fa-chevron-right text-muted" style="font-size: 0.8rem;"></i>' +
                    '</td>';
                tbody.appendChild(row);
            });

            // Atualiza contagem no rodapé
            document.getElementById('propertiesCount').innerHTML =
                'Exibindo <strong>' + properties.length + '</strong> de <strong>' + properties.length + '</strong> propriedade' + (properties.length > 1 ? 's' : '');
        });
    }

    // ===== MODAL DE EDIÇÃO =====

    function setupEditModal(producer) {
        document.getElementById('editProducerModal').addEventListener('show.bs.modal', function() {
            document.getElementById('editProducerName').value = producer.name;
            document.getElementById('editProducerDoc').value = producer.doc;
            document.getElementById('editProducerPhone').value = producer.phone;
            document.getElementById('editProducerEmail').value = producer.email;
            document.getElementById('editProducerLocation').value = producer.location;
        });
    }

    // ===== HANDLERS DE SAVE =====

    function setupSaveHandlers(producer) {
        // Salvar edição do produtor
        var saveProducerBtn = document.getElementById('saveEditProducerBtn');
        if (saveProducerBtn) {
            saveProducerBtn.addEventListener('click', function() {
                var name = document.getElementById('editProducerName').value.trim();
                if (!name) {
                    NotificationSystem.warning('Preencha o campo obrigatório: Nome do produtor.', 'Campos Obrigatórios');
                    return;
                }

                var data = {
                    name: name,
                    doc: document.getElementById('editProducerDoc').value.trim(),
                    phone: document.getElementById('editProducerPhone').value.trim(),
                    email: document.getElementById('editProducerEmail').value.trim(),
                    location: document.getElementById('editProducerLocation').value.trim()
                };

                ProducerService.update(producerId, data)
                    .then(function(updated) {
                        NotificationSystem.success('Produtor atualizado com sucesso!', 'Produtor Atualizado');
                        var modal = bootstrap.Modal.getInstance(document.getElementById('editProducerModal'));
                        if (modal) modal.hide();
                        renderProducerProfile(updated);
                    })
                    .catch(function(err) {
                        NotificationSystem.error('Não foi possível atualizar o produtor.', 'Erro ao Atualizar');
                    });
            });
        }

        // Salvar nova propriedade
        var savePropertyBtn = document.getElementById('savePropertyBtn');
        if (savePropertyBtn) {
            savePropertyBtn.addEventListener('click', function() {
                var name = document.getElementById('propertyName').value.trim();
                if (!name) {
                    NotificationSystem.warning('Preencha o campo obrigatório: Nome da propriedade.', 'Campos Obrigatórios');
                    return;
                }

                var data = {
                    name: name,
                    city: document.getElementById('propertyCity').value.trim(),
                    region: document.getElementById('propertyRegion').value.trim()
                };

                PropertyService.create(producerId, data)
                    .then(function() {
                        NotificationSystem.success('Propriedade cadastrada com sucesso!', 'Propriedade Cadastrada');
                        var modal = bootstrap.Modal.getInstance(document.getElementById('addPropertyModal'));
                        if (modal) modal.hide();
                        // Recarrega a tabela
                        PropertyService.getByProducer(producerId).then(function(properties) {
                            renderPropertiesTable(producer, properties);
                        });
                    })
                    .catch(function(err) {
                        NotificationSystem.error('Não foi possível cadastrar a propriedade.', 'Erro ao Cadastrar');
                    });
            });
        }
    }

    // ===== INICIALIZAÇÃO =====
    loadPage();

})();
