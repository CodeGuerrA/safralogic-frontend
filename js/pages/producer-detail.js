// SafraLogic - Lógica da Página de Detalhes do Produtor
// Consome dados de ProducerService e PropertyService

(function() {
    'use strict';

    // Lê o ID do produtor a partir dos parâmetros da URL
    var params = new URLSearchParams(window.location.search);
    var producerId = params.get('producer') || '1';
    var currentProducer = null;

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
            currentProducer = results[0];
            var propertiesResponse = results[1];
            
            // O backend retorna um Page, os dados ficam em .content
            var properties = Array.isArray(propertiesResponse) ? propertiesResponse : (propertiesResponse && propertiesResponse.content ? propertiesResponse.content : []);

            renderProducerProfile(currentProducer);
            renderPropertiesTable(currentProducer, properties);
            setupEditModal();
            setupSaveHandlers();
        })
        .catch(function(err) {
            console.error('Erro ao carregar dados do produtor:', err);
            var msg = (err && err.message) ? err.message : 'Não foi possível carregar os dados do produtor.';
            NotificationSystem.error(msg, 'Falha no Carregamento');
        });
    }

    // ===== RENDERIZAÇÃO DO PERFIL =====

    function renderProducerProfile(producer) {
        document.getElementById('breadcrumbProducer').textContent = producer.name;
        document.getElementById('producerNameTitle').textContent = producer.name;
        document.getElementById('producerDoc').textContent = Formatter.formatDocument(producer.document || producer.doc);
        document.getElementById('producerEmail').textContent = producer.email || '—';
        document.getElementById('producerPhone').textContent = Formatter.formatPhone(producer.whatsapp);
        
        const locEl = document.getElementById('producerLocation');
        if (locEl) locEl.textContent = producer.location || '—';
        
        document.title = producer.name + ' - SafraLogic';

        // Avatar
        var avatar = document.getElementById('producerAvatar');
        if (avatar) {
            avatar.textContent = producer.initials || (producer.name ? producer.name.substring(0, 2).toUpperCase() : '??');
            avatar.style.backgroundColor = producer.avatarBg || '#DBEAFE';
            avatar.style.color = producer.avatarColor || '#1D4ED8';
        }
    }

    // ===== RENDERIZAÇÃO DA TABELA DE PROPRIEDADES =====
    function renderPropertiesTable(producer, properties) {
        var tbody = document.getElementById('propertiesTableBody');
        tbody.innerHTML = '';

        // Conta talhões de cada propriedade
        var propertyPromises = properties.map(function(prop) {
            return FieldService.getByProperty(prop.id)
                .then(function(fieldsResponse) {
                    // O backend retorna um Page, os dados ficam em .content
                    var fields = Array.isArray(fieldsResponse) ? fieldsResponse : (fieldsResponse && fieldsResponse.content ? fieldsResponse.content : []);
                    prop._fieldCount = fields.length;
                    return prop;
                })
                .catch(function(err) {
                    console.warn('Erro ao carregar talhões da propriedade ' + prop.id, err);
                    prop._fieldCount = 0;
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
                            '<div class="rounded-3 d-flex align-items-center justify-content-center" style="width: 36px; height: 36px; min-width: 36px; background-color: ' + (prop.iconBg || '#DCFCE7') + '; color: ' + (prop.iconColor || '#166534') + ';">' +
                                '<i class="fas fa-tractor" style="font-size: 0.85rem;"></i>' +
                            '</div>' +
                            '<div class="fw-semibold text-dark">' + prop.name + '</div>' +
                        '</div>' +
                    '</td>' +
                    '<td>' + (prop.city || '—') + '</td>' +
                    '<td class="text-muted">' + (prop.state || prop.region || '—') + '</td>' +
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

    function setupEditModal() {
        document.getElementById('editProducerModal').addEventListener('show.bs.modal', function() {
            if (!currentProducer) return;
            document.getElementById('editProducerName').value = currentProducer.name || '';
            document.getElementById('editProducerDoc').value = currentProducer.document || currentProducer.doc || '';
            document.getElementById('editProducerPhone').value = currentProducer.whatsapp || '';
            document.getElementById('editProducerEmail').value = currentProducer.email || '';
        });
    }

    // ===== HANDLERS DE SAVE =====

    function setupSaveHandlers() {
        // Salvar edição do produtor
        var deleteProducerBtn = document.getElementById('deleteProducerBtn');
        if (deleteProducerBtn) {
            deleteProducerBtn.addEventListener('click', function() {
                if (!currentProducer) return;
                NotificationSystem.confirm({
                    title: 'Excluir Produtor',
                    message: 'Deseja realmente excluir o produtor <strong>' + currentProducer.name + '</strong>? Esta ação excluirá todas as fazendas e dados associados a ele e não pode ser desfeita.',
                    confirmText: 'Excluir',
                    confirmClass: 'btn-danger',
                    onConfirm: function() {
                        ProducerService.delete(producerId).then(function() {
                            NotificationSystem.success('Produtor excluído com sucesso.');
                            setTimeout(function() {
                                window.location.href = 'producers.html';
                            }, 1000);
                        }).catch(function(err) {
                            var msg = (err && err.message) ? err.message : 'Erro ao excluir produtor.';
                            NotificationSystem.error(msg, 'Erro');
                        });
                    }
                });
            });
        }

        var saveProducerBtn = document.getElementById('saveEditProducerBtn');
        if (saveProducerBtn) {
            saveProducerBtn.addEventListener('click', function() {
                var name = document.getElementById('editProducerName').value.trim();
                var docRaw = document.getElementById('editProducerDoc').value || '';
                var docValue = docRaw.replace(/\D/g, '');
                
                if (!name) {
                    NotificationSystem.warning('Preencha o campo obrigatório: Nome do produtor.', 'Campos Obrigatórios');
                    return;
                }

                var data = {
                    name: name,
                    whatsapp: document.getElementById('editProducerPhone').value.trim(),
                    email: document.getElementById('editProducerEmail').value.trim()
                };

                // Identifica se é CPF ou CNPJ pelo tamanho
                if (docValue.length === 11) {
                    data.cpf = docRaw.trim();
                } else if (docValue.length === 14) {
                    data.cnpj = docRaw.trim();
                } else if (docValue.length > 0) {
                    NotificationSystem.warning('Documento inválido. Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).', 'Documento Inválido');
                    return;
                }

                ProducerService.update(producerId, data)
                    .then(function(updated) {
                        NotificationSystem.success('Produtor atualizado com sucesso!', 'Produtor Atualizado');
                        var modal = bootstrap.Modal.getInstance(document.getElementById('editProducerModal'));
                        if (modal) modal.hide();
                        renderProducerProfile(updated);
                        // Atualiza o objeto local para futuras referências
                        currentProducer = updated;
                    })
                    .catch(function(err) {
                        console.error('Erro ao atualizar produtor:', err);
                        var msg = (err && err.message) ? err.message : 'Não foi possível atualizar o produtor.';
                        NotificationSystem.error(msg, 'Erro ao Atualizar');
                    });
            });
        }

        // Salvar nova propriedade
        var savePropertyBtn = document.getElementById('savePropertyBtn');
        if (savePropertyBtn) {
            savePropertyBtn.addEventListener('click', function() {
                var name = document.getElementById('farmName').value.trim();
                if (!name) {
                    NotificationSystem.warning('Preencha o campo obrigatório: Nome da fazenda.', 'Campos Obrigatórios');
                    return;
                }

                var data = {
                    name: name,
                    city: document.getElementById('farmCity').value.trim(),
                    state: document.getElementById('farmRegion').value.trim()
                };

                PropertyService.create(producerId, data)
                    .then(function() {
                        NotificationSystem.success('Fazenda cadastrada com sucesso!', 'Fazenda Cadastrada');
                        var modal = bootstrap.Modal.getInstance(document.getElementById('addPropertyModal'));
                        if (modal) modal.hide();
                        document.getElementById('propertyForm').reset();
                        // Recarrega a tabela
                        PropertyService.getByProducer(producerId).then(function(propertiesResponse) {
                            var properties = Array.isArray(propertiesResponse) ? propertiesResponse : (propertiesResponse && propertiesResponse.content ? propertiesResponse.content : []);
                            renderPropertiesTable(currentProducer, properties);
                        });
                    })
                    .catch(function(err) {
                        var msg = (err && err.message) ? err.message : 'Não foi possível cadastrar a fazenda.';
                        NotificationSystem.error(msg, 'Erro ao Cadastrar');
                    });
            });
        }
    }

    // ===== INICIALIZAÇÃO =====
    loadPage();

})();
