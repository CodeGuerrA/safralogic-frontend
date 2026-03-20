// SafraLogic - Orquestrador da Página de Detalhes do Talhão
// Cria namespace compartilhado e gerencia estado global da página

(function() {
    'use strict';

    // ===== PARÂMETROS DA URL =====

    var params = new URLSearchParams(window.location.search);
    var fieldId = params.get('field') || '1';
    var fieldName = params.get('name') || 'Talhão 01';
    var fieldAreaParam = params.get('area') || '0';
    var propertyName = params.get('propertyName') || 'Propriedade';
    var propertyId = params.get('property') || '';
    var producerName = params.get('producerName') || 'Produtor';
    var producerId = params.get('producer') || '';
    var fieldCrop = params.get('crop') || 'Soja';
    var fieldSoil = params.get('soil');

    // ===== ESTADO COMPARTILHADO =====

    var state = {
        fieldId: fieldId,
        viewFilter: 'current',
        currentCycle: null,
        cyclesHistory: [],
        visitsData: [],
        soilAnalysesData: [],
        visitEditMode: false,
        editingVisitId: null,
        editingVisitIndex: null
    };

    // ===== UTILITÁRIOS =====

    function formatDate(dateStr) {
        if (!dateStr) return '';
        var parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        return parts[2] + '/' + parts[1] + '/' + parts[0];
    }

    // ===== NAMESPACE GLOBAL =====

    window.FieldDetail = {
        state: state,
        formatDate: formatDate,
        // Callbacks registrados pelos módulos
        renderVisits: null,
        renderSoilAnalyses: null,
        loadOperations: null
    };

    // ===== INICIALIZAÇÃO DA PÁGINA (ESTÁTICO) =====

    // Breadcrumb
    document.getElementById('breadcrumbField').textContent = fieldName;
    var producerLink = document.getElementById('breadcrumbProducerLink');
    producerLink.textContent = producerName;
    producerLink.href = 'producer-detail.html?producer=' + producerId + '&name=' + encodeURIComponent(producerName);
    var propertyLink = document.getElementById('breadcrumbPropertyLink');
    propertyLink.textContent = propertyName;
    propertyLink.href = 'property-detail.html?property=' + propertyId + '&name=' + encodeURIComponent(propertyName) + '&producer=' + producerId + '&producerName=' + encodeURIComponent(producerName);

    // Conteúdo da página
    document.getElementById('fieldNameTitle').textContent = fieldName;
    document.getElementById('fieldArea').textContent = fieldAreaParam + ' ha';
    document.getElementById('fieldProperty').textContent = propertyName;
    document.getElementById('fieldProducer').textContent = producerName;
    document.getElementById('fieldCrop').textContent = fieldCrop;
    document.title = fieldName + ' - SafraLogic';

    // Solo
    if (fieldSoil) {
        var soilMap = {
            'argiloso': 'Argiloso', 'arenoso': 'Arenoso',
            'misto': 'Misto / Franco', 'humifero': 'Humífero', 'calcario': 'Calcário'
        };
        var soilLabel = soilMap[fieldSoil] || fieldSoil;
        var infoContainer = document.querySelector('.field-profile-card .d-flex.flex-wrap.gap-4');
        if (infoContainer) {
            var soilDiv = document.createElement('div');
            soilDiv.className = 'field-info-item';
            soilDiv.innerHTML = '<i class="fas fa-mountain"></i><span id="fieldSoilDisplay">' + soilLabel + '</span>';
            infoContainer.appendChild(soilDiv);
        }
    }

    // Link de voltar
    document.getElementById('backLink').href = 'property-detail.html?property=' + propertyId + '&name=' + encodeURIComponent(propertyName) + '&producer=' + producerId + '&producerName=' + encodeURIComponent(producerName);
    document.getElementById('backLinkProperty').textContent = propertyName;

    // ===== CARREGAMENTO DE DADOS DINÂMICOS =====

    function loadPageData() {
        var loadChain = Promise.resolve();

        if ((!propertyName || propertyName === 'Propriedade' || !producerName || producerName === 'Produtor') && fieldId) {
            loadChain = FieldService.getAll().then(function(allFields) {
                var field = allFields.find(function(f) { return f.id == fieldId; });
                if (field) {
                    fieldName = field.name;
                    fieldAreaParam = field.area;
                    fieldCrop = field.crop;
                    fieldSoil = field.soil;
                    propertyId = field.propertyId;

                    if (propertyId) {
                        return PropertyService.getById(propertyId).then(function(prop) {
                            propertyName = prop.name;
                            producerId = prop.producerId;
                            return ProducerService.getById(producerId).then(function(prod) {
                                producerName = prod.name;
                                updateStaticInfo();
                            });
                        });
                    }
                }
            });
        }

        loadChain.then(function() {
            return Promise.all([
                VisitService.getByField(fieldId),
                CycleService.getByField(fieldId),
                SoilAnalysisService.getByField(fieldId)
            ]);
        })
        .then(function(results) {
            state.visitsData = results[0] || [];
            var allCycles = results[1] || [];
            state.soilAnalysesData = results[2] || [];

            state.currentCycle = null;
            state.cyclesHistory = [];
            for (var i = 0; i < allCycles.length; i++) {
                if (allCycles[i].status === 'ACTIVE') {
                    state.currentCycle = allCycles[i];
                } else {
                    state.cyclesHistory.push(allCycles[i]);
                }
            }

            if (!state.currentCycle) {
                state.currentCycle = {
                    id: 'current', name: 'Safra 2025/26 — ' + (fieldCrop || 'Soja'),
                    culture: fieldCrop || 'Soja', startDate: '2025-10-01', status: 'ACTIVE'
                };
            }

            state.viewFilter = state.currentCycle.id;

            var cycleLabel = document.getElementById('currentCycleLabel');
            if (cycleLabel) cycleLabel.textContent = state.currentCycle.name;

            if (window.FieldDetail.renderVisits) window.FieldDetail.renderVisits(true);
            if (window.FieldDetail.renderSoilAnalyses) window.FieldDetail.renderSoilAnalyses();
            if (window.FieldDetail.loadOperations) window.FieldDetail.loadOperations();
        })
        .catch(function(err) {
            console.error('Erro ao carregar dados do talhão:', err);
            NotificationSystem.error('Não foi possível carregar os dados do talhão.', 'Falha no Carregamento');
        });
    }

    function updateStaticInfo() {
        document.getElementById('breadcrumbField').textContent = fieldName;

        var producerLink = document.getElementById('breadcrumbProducerLink');
        producerLink.textContent = producerName;
        producerLink.href = 'producer-detail.html?producer=' + producerId + '&name=' + encodeURIComponent(producerName);

        var propertyLink = document.getElementById('breadcrumbPropertyLink');
        propertyLink.textContent = propertyName;
        propertyLink.href = 'property-detail.html?property=' + propertyId + '&name=' + encodeURIComponent(propertyName) + '&producer=' + producerId + '&producerName=' + encodeURIComponent(producerName);

        document.getElementById('fieldNameTitle').textContent = fieldName;
        document.getElementById('fieldArea').textContent = fieldAreaParam + ' ha';
        document.getElementById('fieldProperty').textContent = propertyName;
        document.getElementById('fieldProducer').textContent = producerName;
        document.getElementById('fieldCrop').textContent = fieldCrop;
        document.title = fieldName + ' - SafraLogic';

        document.getElementById('backLink').href = 'property-detail.html?property=' + propertyId + '&name=' + encodeURIComponent(propertyName) + '&producer=' + producerId + '&producerName=' + encodeURIComponent(producerName);
        document.getElementById('backLinkProperty').textContent = propertyName;
    }

    // ===== MODAL DE EDIÇÃO DO TALHÃO =====

    document.getElementById('editFieldModal').addEventListener('show.bs.modal', function() {
        document.getElementById('editFieldName').value = fieldName;
        document.getElementById('editFieldArea').value = fieldAreaParam;
        document.getElementById('editFieldCrop').value = fieldCrop;
        if (fieldSoil) {
            document.getElementById('editFieldSoil').value = fieldSoil;
        }
    });

    // ===== HANDLER: SALVAR EDIÇÃO DO TALHÃO =====

    var saveFieldBtn = document.getElementById('saveFieldChangesBtn');
    if (saveFieldBtn) {
        saveFieldBtn.addEventListener('click', function() {
            var name = document.getElementById('editFieldName').value.trim();
            if (!name) {
                NotificationSystem.warning('Preencha o campo obrigatório: Nome do talhão.', 'Campos Obrigatórios');
                return;
            }

            var data = {
                name: name,
                area: document.getElementById('editFieldArea').value.trim(),
                crop: document.getElementById('editFieldCrop').value.trim(),
                soil: document.getElementById('editFieldSoil') ? document.getElementById('editFieldSoil').value : ''
            };

            FieldService.update(fieldId, data)
                .then(function(updated) {
                    NotificationSystem.success('Talhão atualizado com sucesso!', 'Talhão Atualizado');
                    var modal = bootstrap.Modal.getInstance(document.getElementById('editFieldModal'));
                    if (modal) modal.hide();
                    document.getElementById('fieldNameTitle').textContent = updated.name;
                    document.getElementById('fieldArea').textContent = (updated.area || '0') + ' ha';
                    document.getElementById('fieldCrop').textContent = updated.crop || '';
                    fieldName = updated.name;
                    fieldAreaParam = updated.area;
                    fieldCrop = updated.crop;
                })
                .catch(function(err) {
                    NotificationSystem.error('Não foi possível atualizar o talhão.', 'Erro ao Atualizar');
                });
        });
    }

    // ===== HANDLER: ENCERRAR CICLO =====

    var endCycleBtn = document.getElementById('confirmEndCycleBtn');
    if (endCycleBtn) {
        endCycleBtn.addEventListener('click', function() {
            if (!state.currentCycle || !state.currentCycle.id) return;

            CycleService.endCycle(state.currentCycle.id)
                .then(function() {
                    NotificationSystem.success('Ciclo encerrado com sucesso!', 'Ciclo Encerrado');
                    var modal = bootstrap.Modal.getInstance(document.getElementById('endCycleModal'));
                    if (modal) modal.hide();
                    loadPageData();
                })
                .catch(function(err) {
                    var msg = (err && err.message) || 'Não foi possível encerrar o ciclo.';
                    NotificationSystem.error(msg, 'Erro ao Encerrar');
                });
        });
    }

    // ===== HANDLER: INICIAR CICLO =====

    var startCycleBtn = document.getElementById('confirmNewCycleBtn');
    if (startCycleBtn) {
        startCycleBtn.addEventListener('click', function() {
            CycleService.startCycle(fieldId)
                .then(function() {
                    NotificationSystem.success('Novo ciclo iniciado com sucesso!', 'Ciclo Iniciado');
                    var modal = bootstrap.Modal.getInstance(document.getElementById('newCycleModal'));
                    if (modal) modal.hide();
                    loadPageData();
                })
                .catch(function(err) {
                    var msg = (err && err.message) || 'Não foi possível iniciar o ciclo.';
                    NotificationSystem.error(msg, 'Erro ao Iniciar');
                });
        });
    }

    // ===== HANDLER: PULAR NOVO CICLO =====

    var skipCycleBtn = document.getElementById('skipNewCycleBtn');
    if (skipCycleBtn) {
        skipCycleBtn.addEventListener('click', function() {
            var modal = bootstrap.Modal.getInstance(document.getElementById('startCycleModal'));
            if (modal) modal.hide();
            NotificationSystem.info('Nenhum ciclo foi iniciado. Você pode iniciar um novo ciclo a qualquer momento.', 'Sem Ciclo Ativo');
        });
    }

    // ===== INICIALIZAÇÃO (aguarda módulos carregarem) =====

    document.addEventListener('DOMContentLoaded', function() {
        loadPageData();
    });

})();
