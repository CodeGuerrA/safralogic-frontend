// SafraLogic - Orquestrador da Página de Detalhes do Talhão
// Cria namespace compartilhado e gerencia estado global da página

(function() {
    'use strict';

    // ===== PARÂMETROS DA URL =====

    var params = new URLSearchParams(window.location.search);
    var fieldId = params.get('field') || '';
    var fieldName = params.get('name') || '';
    var fieldAreaParam = params.get('area') || '0';
    var propertyName = params.get('propertyName') || '';
    var propertyId = params.get('property') || '';
    var producerName = params.get('producerName') || '';
    var producerId = params.get('producer') || '';
    var fieldCrop = params.get('crop') || '';
    var fieldSoil = params.get('soil') || '';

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
        editingVisitIndex: null,
        // Cycle history selection
        selectedCycleId: null,
        selectedCycleName: '',
        _cachedVisitsData: null,
        _cachedSoilData: null
    };

    // ===== UTILITÁRIOS =====

    var SOIL_MAP = {
        'argiloso': 'Argiloso', 'arenoso': 'Arenoso',
        'misto': 'Misto / Franco', 'humifero': 'Humífero', 'calcario': 'Calcário'
    };

    function updateSoilDisplay(soilValue) {
        var container = document.getElementById('fieldSoilContainer');
        var label = document.getElementById('fieldSoilDisplay');
        if (!container || !label) return;
        if (soilValue) {
            label.textContent = SOIL_MAP[soilValue] || soilValue;
            container.classList.remove('d-none');
        } else {
            container.classList.add('d-none');
        }
    }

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
        loadOperations: null,
        renderCyclePanel: null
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
    updateSoilDisplay(fieldSoil);

    // Link de voltar
    document.getElementById('backLink').href = 'property-detail.html?property=' + propertyId + '&name=' + encodeURIComponent(propertyName) + '&producer=' + producerId + '&producerName=' + encodeURIComponent(producerName);
    document.getElementById('backLinkProperty').textContent = propertyName;

    // ===== CARREGAMENTO DE DADOS DINÂMICOS =====

    function loadPageData() {
        var loadChain = Promise.resolve();

        if ((!propertyName || !producerName) && fieldId) {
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
            // Usamos catch individual em cada serviço para que a página funcione 
            // mesmo se uma das APIs (como a de solo) der erro 500 no backend.
            return Promise.all([
                VisitService.getByField(fieldId).catch(function(err) { console.error('Erro visitas:', err); return []; }),
                CycleService.getByField(fieldId).catch(function(err) { console.error('Erro ciclo:', err); return []; }),
                SoilAnalysisService.getByField(fieldId).catch(function(err) { console.error('Erro solo:', err); return []; })
            ]);
        })
        .then(function(results) {
            // Com a normalização global no ApiClient, results[N] já contém o array limpo (ou vazio)
            state.visitsData = results[0] || [];
            var allCycles = results[1] || [];
            state.soilAnalysesData = results[2] || [];

            // Cache for restoring when user re-selects the active cycle
            state._cachedVisitsData = state.visitsData.slice();
            state._cachedSoilData = state.soilAnalysesData.slice();

            state.currentCycle = null;
            state.cyclesHistory = [];
            for (var i = 0; i < allCycles.length; i++) {
                if (allCycles[i].status === 'ACTIVE') {
                    state.currentCycle = allCycles[i];
                } else {
                    state.cyclesHistory.push(allCycles[i]);
                }
            }

            var cycleBadge = document.getElementById('cycleDisplayBadge');
            var cycleLabel = document.getElementById('currentCycleLabel');
            var endCycleBtnEl = document.getElementById('endCycleBtn');
            var startVisitBtnEl = document.getElementById('startVisitBtn');
            var startCycleBtnEl = document.getElementById('startCycleToolbarBtn');

            var hasActiveCycle = !!state.currentCycle;

            // TOGGLE DE ELEMENTOS (Sincronização Final)
            if (startCycleBtnEl) startCycleBtnEl.classList.toggle('d-none', hasActiveCycle);

            if (hasActiveCycle) {
                state.viewFilter = state.currentCycle.id;
            } else {
                state.viewFilter = '__no_cycle__';
            }

            if (window.FieldDetail.renderVisits) window.FieldDetail.renderVisits(true);
            if (window.FieldDetail.renderSoilAnalyses) window.FieldDetail.renderSoilAnalyses();
            if (window.FieldDetail.loadOperations) window.FieldDetail.loadOperations();

            // Se não houver ciclo ativo, seleciona o primeiro do histórico e busca seus dados
            if (!state.currentCycle && state.cyclesHistory.length > 0) {
                if (window.FieldDetail.renderCyclePanel) window.FieldDetail.renderCyclePanel();
                if (window.FieldDetail.selectCycle) {
                    window.FieldDetail.selectCycle(state.cyclesHistory[0]);
                }
            } else {
                state.selectedCycleId = state.currentCycle ? state.currentCycle.id : null;
                state.selectedCycleName = state.currentCycle ? state.currentCycle.name : '';
                if (window.FieldDetail.renderCyclePanel) window.FieldDetail.renderCyclePanel();
                if (window.FieldDetail.toggleActionButtons) {
                    window.FieldDetail.toggleActionButtons(hasActiveCycle);
                }
            }
        })
        .catch(function(err) {
            console.error('Erro crítico ao carregar dados do talhão:', err);
            NotificationSystem.error('Não foi possível carregar as informações do talhão.', 'Falha Geral');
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
        updateSoilDisplay(fieldSoil);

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
                    fieldSoil = updated.soil || '';
                    updateSoilDisplay(fieldSoil);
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
