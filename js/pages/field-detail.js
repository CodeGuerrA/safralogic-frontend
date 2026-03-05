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
                if (allCycles[i].status === 'active') {
                    state.currentCycle = allCycles[i];
                } else {
                    state.cyclesHistory.push(allCycles[i]);
                }
            }

            if (!state.currentCycle) {
                state.currentCycle = {
                    id: 'current', name: 'Safra 2025/26 — ' + (fieldCrop || 'Soja'),
                    culture: fieldCrop || 'Soja', startDate: '2025-10-01', status: 'active'
                };
            }

            state.viewFilter = state.currentCycle.id;

            renderCycleDropdown();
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

    // ===== GERENCIAMENTO DE CICLOS =====

    function switchCycle(cycleId) {
        state.viewFilter = cycleId;
        renderCycleDropdown();

        var label = document.getElementById('currentCycleLabel');
        var addButtons = document.querySelectorAll('.tab-section-header button.btn-primary, .tab-section-header button.btn-light');
        var endCycleBtn = document.querySelector('[data-bs-target="#endCycleModal"]');

        if (cycleId === state.currentCycle.id) {
            label.textContent = state.currentCycle.name;
            label.classList.remove('text-muted');
            label.classList.add('fw-medium');
            if (endCycleBtn) endCycleBtn.disabled = false;
            addButtons.forEach(function(btn) { btn.style.display = 'inline-flex'; });
        } else {
            var cycle = null;
            for (var i = 0; i < state.cyclesHistory.length; i++) {
                if (state.cyclesHistory[i].id === cycleId) { cycle = state.cyclesHistory[i]; break; }
            }
            label.textContent = cycle ? cycle.name + ' (Histórico)' : 'Histórico';
            label.classList.add('text-muted');
            if (endCycleBtn) endCycleBtn.disabled = true;
            addButtons.forEach(function(btn) { btn.style.display = 'none'; });
        }

        // Notifica módulos sobre troca de ciclo
        var cycleName = label.textContent;
        NotificationSystem.info('Visualizando ciclo: ' + cycleName, 'Ciclo Alterado');

        if (window.FieldDetail.renderVisits) window.FieldDetail.renderVisits(true);
        if (window.FieldDetail.renderSoilAnalyses) window.FieldDetail.renderSoilAnalyses();

        var opTab = document.getElementById('operations-tab');
        if (opTab && opTab.classList.contains('active') && window.FieldDetail.loadOperations) {
            window.FieldDetail.loadOperations();
        }
    }
    window.switchCycle = switchCycle;

    function renderCycleDropdown() {
        var menu = document.getElementById('cycleDropdownMenu');
        if (!menu || !state.currentCycle) return;

        var html = '<li><h6 class="dropdown-header small text-uppercase fw-bold">Histórico de Cultivos</h6></li>';

        html += '<li><a class="dropdown-item ' + (state.viewFilter === state.currentCycle.id ? 'active' : '') + ' d-flex justify-content-between align-items-center" href="#" onclick="switchCycle(\'' + state.currentCycle.id + '\')">';
        html += '<span>' + state.currentCycle.name + '</span>';
        html += '<span class="badge bg-success bg-opacity-10 text-success rounded-pill" style="font-size: 0.65rem;">Atual</span>';
        html += '</a></li>';

        if (state.cyclesHistory.length > 0) {
            html += '<li><hr class="dropdown-divider"></li>';
            state.cyclesHistory.forEach(function(cycle) {
                html += '<li><a class="dropdown-item ' + (state.viewFilter === cycle.id ? 'active' : '') + ' d-flex justify-content-between align-items-center" href="#" onclick="switchCycle(\'' + cycle.id + '\')">';
                html += '<span>' + cycle.name + '</span>';
                html += '<span class="badge bg-secondary bg-opacity-10 text-secondary rounded-pill" style="font-size: 0.65rem;">Encerrado</span>';
                html += '</a></li>';
            });
        } else {
            html += '<li><div class="dropdown-item text-muted small fst-italic">Nenhum histórico disponível</div></li>';
        }
        menu.innerHTML = html;
    }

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
            var endDate = document.getElementById('endCycleDate').value;
            if (!endDate) {
                NotificationSystem.warning('Preencha o campo obrigatório: Data de encerramento.', 'Campos Obrigatórios');
                return;
            }

            var data = {
                endDate: endDate,
                yield: document.getElementById('endCycleYield') ? document.getElementById('endCycleYield').value.trim() : '',
                notes: document.getElementById('endCycleNotes') ? document.getElementById('endCycleNotes').value.trim() : ''
            };

            CycleService.endCycle(state.currentCycle.id, data)
                .then(function() {
                    NotificationSystem.success('Ciclo encerrado com sucesso!', 'Ciclo Encerrado');
                    var modal = bootstrap.Modal.getInstance(document.getElementById('endCycleModal'));
                    if (modal) modal.hide();
                    loadPageData();
                })
                .catch(function(err) {
                    NotificationSystem.error('Não foi possível encerrar o ciclo.', 'Erro ao Encerrar');
                });
        });
    }

    // ===== HANDLER: INICIAR CICLO =====

    var startCycleBtn = document.getElementById('confirmNewCycleBtn');
    if (startCycleBtn) {
        startCycleBtn.addEventListener('click', function() {
            var culture = document.getElementById('newCycleCrop') ? document.getElementById('newCycleCrop').value.trim() : '';
            if (!culture) {
                NotificationSystem.warning('Preencha o campo obrigatório: Cultura.', 'Campos Obrigatórios');
                return;
            }

            var startDate = document.getElementById('newCycleStartDate') ? document.getElementById('newCycleStartDate').value : new Date().toISOString().split('T')[0];
            var safraName = document.getElementById('newCycleName') ? document.getElementById('newCycleName').value.trim() : ('Safra — ' + culture);

            var data = {
                name: safraName,
                culture: culture,
                startDate: startDate
            };

            CycleService.startCycle(fieldId, data)
                .then(function() {
                    NotificationSystem.success('Novo ciclo iniciado com sucesso!', 'Ciclo Iniciado');
                    var modal = bootstrap.Modal.getInstance(document.getElementById('newCycleModal'));
                    if (modal) modal.hide();
                    loadPageData();
                })
                .catch(function(err) {
                    NotificationSystem.error('Não foi possível iniciar o ciclo.', 'Erro ao Iniciar');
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
