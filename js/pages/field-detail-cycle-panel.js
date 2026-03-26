// SafraLogic - Módulo do Seletor de Ciclos (Versão Moderna)
// Depende de: window.FieldDetail (field-detail.js), CycleService

(function() {
    'use strict';

    var FD = window.FieldDetail;
    var state = FD.state;

    // ===== UTILITÁRIOS =====

    function formatDate(dateStr) {
        if (!dateStr) return '';
        var parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        return parts[2] + '/' + parts[1] + '/' + parts[0];
    }

    function formatCycleDates(cycle) {
        if (!cycle.startDate) return '';
        var start = formatDate(cycle.startDate);
        var end = cycle.endDate ? formatDate(cycle.endDate) : 'hoje';
        return start + ' \u2013 ' + end;
    }

    // ===== RENDERIZAÇÃO DO SELETOR =====

    function renderCyclePanel() {
        var container = document.getElementById('cyclePanel');
        if (!container) return;

        var currentCycle = state.currentCycle;
        var history = state.cyclesHistory || [];
        var selectedCycle = findCycleById(state.selectedCycleId);
        
        // Se não houver seleção nem ciclo ativo, tenta pegar o primeiro do histórico
        if (!selectedCycle && !currentCycle && history.length > 0) {
            selectedCycle = history[0];
            state.selectedCycleId = selectedCycle.id;
        } else if (!selectedCycle && currentCycle) {
            selectedCycle = currentCycle;
        }

        if (!selectedCycle && history.length === 0) {
            container.innerHTML = '<div class="text-center w-100 py-2"><p class="text-muted small mb-0">Nenhum ciclo registrado para este talhão.</p></div>';
            return;
        }

        var isHistorical = selectedCycle && selectedCycle.status !== 'ACTIVE';
        var dateRange = selectedCycle ? formatCycleDates(selectedCycle) : '';

        var html = `
            <div class="cycle-selector-info">
                <div class="cycle-selector-icon">
                    <i class="fas ${isHistorical ? 'fa-history' : 'fa-leaf'}"></i>
                </div>
                <div class="cycle-selector-details">
                    <span class="cycle-selector-label">Ciclo em Visualização</span>
                    <h2 class="cycle-selector-value">${selectedCycle ? (selectedCycle.name || 'Ciclo ' + selectedCycle.id) : 'Nenhum Selecionado'}</h2>
                    <span class="cycle-selector-dates">${dateRange}</span>
                </div>
                <div class="ms-3">
                    ${isHistorical ? 
                        '<div class="mode-indicator history-mode"><i class="fas fa-eye"></i> Visualizando Histórico</div>' : 
                        '<div class="mode-indicator active-mode"><i class="fas fa-check-circle"></i> Ciclo Ativo</div>'
                    }
                </div>
            </div>

            <div class="cycle-dropdown-wrapper">
                <button class="cycle-dropdown-btn" id="cycleDropdownBtn">
                    <span>Trocar Safra / Histórico</span>
                    <i class="fas fa-chevron-down ms-2 small opacity-50"></i>
                </button>
                <div class="cycle-dropdown-menu" id="cycleDropdownMenu">
                    ${currentCycle ? `
                        <div class="cycle-dropdown-header">Ciclo Atual</div>
                        <div class="cycle-item ${state.selectedCycleId === currentCycle.id ? 'selected' : ''}" data-cycle-id="${currentCycle.id}">
                            <span class="cycle-item-name">${currentCycle.name}</span>
                            <span class="cycle-item-dates">${formatCycleDates(currentCycle)} (Ativo)</span>
                        </div>
                    ` : ''}

                    ${history.length > 0 ? `
                        <div class="cycle-dropdown-header mt-2">Histórico de Safras</div>
                        ${history.map(function(c) {
                            return `
                                <div class="cycle-item ${state.selectedCycleId === c.id ? 'selected' : ''}" data-cycle-id="${c.id}">
                                    <span class="cycle-item-name">${c.name}</span>
                                    <span class="cycle-item-dates">${formatCycleDates(c)}</span>
                                </div>
                            `;
                        }).join('')}
                    ` : ''}
                </div>
            </div>
        `;

        container.innerHTML = html;
        bindEvents();
    }

    function findCycleById(id) {
        if (state.currentCycle && state.currentCycle.id === id) return state.currentCycle;
        return (state.cyclesHistory || []).find(function(c) { return c.id === id; });
    }

    // ===== EVENTOS =====

    function bindEvents() {
        var btn = document.getElementById('cycleDropdownBtn');
        var menu = document.getElementById('cycleDropdownMenu');
        if (!btn || !menu) return;

        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            menu.classList.toggle('show');
        });

        document.addEventListener('click', function() {
            menu.classList.remove('show');
        });

        menu.querySelectorAll('.cycle-item').forEach(function(item) {
            item.addEventListener('click', function() {
                var cycleId = parseInt(this.getAttribute('data-cycle-id'), 10);
                var cycle = findCycleById(cycleId);
                if (cycle) {
                    selectCycle(cycle);
                }
            });
        });
    }

    // ===== SELEÇÃO DE CICLO =====

    function selectCycle(cycle) {
        if (!cycle) return;
        var isActive = cycle.status === 'ACTIVE';

        // Atualiza estado compartilhado
        state.selectedCycleId = cycle.id;
        state.selectedCycleName = cycle.name || '';
        state.viewFilter = cycle.id;

        // Feedback visual no body para contextos CSS (ex: mudar fundo das tabs)
        if (!isActive) {
            document.body.classList.add('historical-view-active');
        } else {
            document.body.classList.remove('historical-view-active');
        }

        // Re-renderiza o seletor para fechar dropdown e atualizar textos
        renderCyclePanel();

        // Controla botões de ação (Iniciar Visita, etc)
        toggleActionButtons(isActive);

        // Carrega dados específicos do ciclo selecionado
        if (isActive) {
            state.visitsData = (state._cachedVisitsData || []).slice();
            state.soilAnalysesData = (state._cachedSoilData || []).slice();
            callRenderCallbacks();
        } else {
            // Loader visual simples nos tab-contents
            setLoadingState(true);

            Promise.all([
                CycleService.getVisits(cycle.id).catch(function() { return []; }),
                CycleService.getSoilAnalyses(cycle.id).catch(function() { return []; })
            ]).then(function(results) {
                state.visitsData = results[0] || [];
                state.soilAnalysesData = results[1] || [];
                setLoadingState(false);
                callRenderCallbacks();
            });
        }
    }

    function setLoadingState(isLoading) {
        var containers = ['visitsTimeline', 'analysisTableBody'];
        containers.forEach(function(id) {
            var el = document.getElementById(id);
            if (el && isLoading) {
                el.style.opacity = '0.5';
                el.style.pointerEvents = 'none';
            } else if (el) {
                el.style.opacity = '1';
                el.style.pointerEvents = 'all';
            }
        });
    }

    function callRenderCallbacks() {
        if (FD.renderVisits) FD.renderVisits(true);
        if (FD.renderSoilAnalyses) FD.renderSoilAnalyses();
        if (FD.loadOperations) FD.loadOperations();
    }

    function toggleActionButtons(isActiveCycleSelected) {
        var hasActiveCycle = !!state.currentCycle;
        var startVisitBtn = document.getElementById('startVisitBtn');
        var startAnalysisBtn = document.getElementById('startAnalysisBtn');
        var uploadBtn = document.querySelector('[data-bs-target="#uploadAnalysisModal"]');
        var endCycleBtn = document.getElementById('endCycleBtn');

        // Botões que só aparecem se o ciclo ativo estiver selecionado
        var isVisible = hasActiveCycle && isActiveCycleSelected;

        if (startVisitBtn) {
            startVisitBtn.classList.toggle('d-none', !isVisible);
        }

        if (startAnalysisBtn) {
            startAnalysisBtn.classList.toggle('d-none', !isVisible);
        }

        // Escondemos o botão de "Encerrar Ciclo" do cabeçalho se estivermos olhando o passado
        if (endCycleBtn) {
            endCycleBtn.classList.toggle('d-none', !isVisible);
        }

        if (uploadBtn) {
            uploadBtn.style.display = isVisible ? 'flex' : 'none';
        }
    }

    // ===== REGISTRO NO NAMESPACE =====

    FD.renderCyclePanel = renderCyclePanel;
    FD.toggleActionButtons = toggleActionButtons;
    FD.selectCycle = selectCycle;

})();
