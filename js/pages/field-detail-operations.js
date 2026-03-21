// SafraLogic - Módulo de Operações
// Depende de: window.FieldDetail (field-detail.js)

(function() {
    'use strict';

    var FD = window.FieldDetail;
    var state = FD.state;

    // ===== ESTADO LOCAL =====

    var operationsData = [];
    var filteredOperations = [];
    var currentPage = 1;
    var itemsPerPage = 5;
    var filterText = '';
    var filterStatus = 'all';
    var filterType = 'all';
    var filterDateStart = '';
    var filterDateEnd = '';
    var lastEmptyFilterKey = null;
    var operationEmptyNotifyTimer = null;
    var operationAllowEmptyNotification = false;

    // ===== ÍCONES E CORES =====

    var TYPE_ICONS = {
        'Plantio':       'fa-seedling',
        'Pulverização':  'fa-spray-can',
        'Aplicação':     'fa-spray-can',
        'Adubação':      'fa-flask',
        'Colheita':      'fa-wheat-awn',
        'Calagem':       'fa-mountain'
    };

    var TYPE_COLORS = {
        'Plantio':       '#10B981',
        'Pulverização':  '#EF4444',
        'Aplicação':     '#EF4444',
        'Adubação':      '#8B5CF6',
        'Colheita':      '#F59E0B',
        'Calagem':       '#06B6D4'
    };

    function getIcon(tipo) {
        if (!tipo) return 'fa-tractor';
        var tipoLower = tipo.toLowerCase();
        var keys = Object.keys(TYPE_ICONS);
        for (var i = 0; i < keys.length; i++) {
            if (tipoLower.indexOf(keys[i].toLowerCase()) !== -1) return TYPE_ICONS[keys[i]];
        }
        return 'fa-tractor';
    }

    function getColor(tipo) {
        if (!tipo) return '#3B82F6';
        var tipoLower = tipo.toLowerCase();
        var keys = Object.keys(TYPE_COLORS);
        for (var i = 0; i < keys.length; i++) {
            if (tipoLower.indexOf(keys[i].toLowerCase()) !== -1) return TYPE_COLORS[keys[i]];
        }
        return '#3B82F6';
    }

    // ===== FILTROS =====

    function initOperationFilters() {
        var searchInput = document.getElementById('opSearchInput');
        var statusFilter = document.getElementById('opStatusFilter');
        var typeFilter = document.getElementById('opTypeFilter');
        var dateStartFilter = document.getElementById('opDateStartFilter');
        var dateEndFilter = document.getElementById('opDateEndFilter');
        var clearFiltersBtn = document.getElementById('opClearFiltersBtn');
        var prevBtn = document.getElementById('opsPagePrev');
        var nextBtn = document.getElementById('opsPageNext');

        if (searchInput) {
            searchInput.addEventListener('input', function(e) {
                filterText = ((e.target.value || '').trim().toLowerCase());
                operationAllowEmptyNotification = false;
                applyFilters();
                scheduleOperationEmptyNotification();
            });

            searchInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    triggerOperationEmptyNotification();
                }
            });
        }

        if (statusFilter) {
            statusFilter.addEventListener('change', function(e) {
                filterStatus = e.target.value;
                clearOperationEmptyNotificationTimer();
                operationAllowEmptyNotification = true;
                applyFilters();
            });
        }

        if (typeFilter) {
            typeFilter.addEventListener('change', function(e) {
                filterType = normalizeText(e.target.value || 'all');
                clearOperationEmptyNotificationTimer();
                operationAllowEmptyNotification = true;
                applyFilters();
            });
        }

        if (dateStartFilter) {
            dateStartFilter.addEventListener('change', function(e) {
                filterDateStart = (e.target.value || '').trim();
                clearOperationEmptyNotificationTimer();
                operationAllowEmptyNotification = true;
                applyFilters();
            });
        }

        if (dateEndFilter) {
            dateEndFilter.addEventListener('change', function(e) {
                filterDateEnd = (e.target.value || '').trim();
                clearOperationEmptyNotificationTimer();
                operationAllowEmptyNotification = true;
                applyFilters();
            });
        }

        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', function() {
                filterText = '';
                filterStatus = 'all';
                filterType = 'all';
                filterDateStart = '';
                filterDateEnd = '';
                currentPage = 1;
                operationAllowEmptyNotification = false;
                clearOperationEmptyNotificationTimer();

                if (searchInput) searchInput.value = '';
                if (statusFilter) statusFilter.value = 'all';
                if (typeFilter) typeFilter.value = 'all';
                if (dateStartFilter) dateStartFilter.value = '';
                if (dateEndFilter) dateEndFilter.value = '';

                applyFilters();
            });
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', function(e) {
                e.preventDefault();
                if (currentPage > 1) {
                    currentPage--;
                    renderOperations();
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', function(e) {
                e.preventDefault();
                var maxPage = Math.ceil(filteredOperations.length / itemsPerPage);
                if (currentPage < maxPage) {
                    currentPage++;
                    renderOperations();
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initOperationFilters);
    } else {
        initOperationFilters();
    }

    function normalizeText(value) {
        var normalized = (value || '').toLowerCase();
        if (typeof normalized.normalize === 'function') {
            normalized = normalized.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }
        return normalized.trim();
    }

    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getTypeLabel(value) {
        if (value === 'plantio') return 'Plantio';
        if (value === 'pulverizacao') return 'Pulverização';
        if (value === 'adubacao') return 'Adubação';
        if (value === 'colheita') return 'Colheita';
        if (value === 'calagem') return 'Calagem';
        return value || 'Tipo';
    }

    function clearOperationEmptyNotificationTimer() {
        if (operationEmptyNotifyTimer) {
            clearTimeout(operationEmptyNotifyTimer);
            operationEmptyNotifyTimer = null;
        }
    }

    function scheduleOperationEmptyNotification() {
        clearOperationEmptyNotificationTimer();
        if (!filterText) return;
        operationEmptyNotifyTimer = setTimeout(function() {
            operationAllowEmptyNotification = true;
            applyFilters();
        }, 500);
    }

    function triggerOperationEmptyNotification() {
        clearOperationEmptyNotificationTimer();
        operationAllowEmptyNotification = true;
        applyFilters();
    }

    function renderOperationActiveFilters() {
        var container = document.getElementById('opActiveFilters');
        if (!container) return;

        var chips = [];
        if (filterText) chips.push('Busca: "' + escapeHtml(filterText) + '"');
        if (filterStatus !== 'all') chips.push('Status: ' + (filterStatus === 'pending' ? 'Pendentes' : 'Finalizado'));
        if (filterType !== 'all') chips.push('Tipo: ' + getTypeLabel(filterType));
        if (filterDateStart) chips.push('De: ' + escapeHtml(FD.formatDate(filterDateStart)));
        if (filterDateEnd) chips.push('Até: ' + escapeHtml(FD.formatDate(filterDateEnd)));

        if (!chips.length) {
            container.classList.add('d-none');
            container.innerHTML = '';
            return;
        }

        var html = '';
        chips.forEach(function(label) {
            html += '<span class="active-filter-chip"><i class="fas fa-filter"></i>' + label + '</span>';
        });
        container.innerHTML = html;
        container.classList.remove('d-none');
    }

    // ===== CARREGAMENTO =====

    function loadOperations() {
        if (typeof OperationService === 'undefined') return;

        OperationService.getByField(state.fieldId)
            .then(function(ops) {
                var isCurrentCycle = state.viewFilter === (state.currentCycle && state.currentCycle.id);
                operationsData = ops.filter(function(op) {
                    if (op.cycleId === state.viewFilter) return true;
                    // Operações criadas com 'current' ou sem cycleId pertencem ao ciclo atual
                    if (isCurrentCycle && (!op.cycleId || op.cycleId === 'current')) return true;
                    return false;
                });
                 operationsData.sort(function(a, b) { return new Date(b.date) - new Date(a.date); });
                 applyFilters();
            })
            .catch(function(err) {
                console.error('Erro ao carregar operações:', err);
                NotificationSystem.error('Não foi possível carregar as operações do talhão.', 'Falha no Carregamento');
                var timeline = document.getElementById('operationsTimeline');
                if(timeline) timeline.innerHTML = '<div class="text-center text-muted py-5">Erro ao carregar operações.</div>';
            });
    }

    function applyFilters() {
        filteredOperations = operationsData.filter(function(op) {
            if (filterStatus === 'pending' && op.status === 'completed') return false;
            if (filterStatus === 'completed' && op.status !== 'completed') return false;

            var opDate = (op.date || '').slice(0, 10);
            if (filterDateStart && (!opDate || opDate < filterDateStart)) return false;
            if (filterDateEnd && (!opDate || opDate > filterDateEnd)) return false;

            if (filterType !== 'all') {
                var tipoNorm = normalizeText(op.tipo || '');
                if (filterType === 'pulverizacao') {
                    if (tipoNorm.indexOf('pulverizacao') === -1 && tipoNorm.indexOf('aplicacao') === -1) return false;
                } else if (tipoNorm.indexOf(filterType) === -1) {
                    return false;
                }
            }

            if (filterText) {
                var searchStr = normalizeText((op.tipo || '') + ' ' + (op.produto || '') + ' ' + (op.maquinario || '') + ' ' + (op.equipamento || ''));
                if (!searchStr.includes(normalizeText(filterText))) return false;
            }

            return true;
        });

        renderOperationActiveFilters();
        currentPage = 1;
        renderOperations();
    }

    // ===== PAGINAÇÃO =====

    function updatePagination() {
        var container = document.getElementById('opsPaginationContainer');
        var info = document.getElementById('opsPaginationInfo');
        var list = document.getElementById('opsPaginationList');

        if (!container || filteredOperations.length === 0) {
            if (container) container.style.setProperty('display', 'none', 'important');
            return;
        }

        container.style.display = 'flex';
        container.style.removeProperty('display');

        var totalItems = filteredOperations.length;
        var totalPages = Math.ceil(totalItems / itemsPerPage);

        var startItem = ((currentPage - 1) * itemsPerPage) + 1;
        var endItem = Math.min((currentPage - 1) * itemsPerPage + itemsPerPage, totalItems);
        info.innerHTML = 'Exibindo <strong>' + startItem + '-' + endItem + '</strong> de <strong>' + totalItems + '</strong> operações';

        var html = '';

        var prevDisabled = currentPage <= 1 ? 'disabled' : '';
        html += '<li class="page-item ' + prevDisabled + '"><a class="page-link border-0 bg-transparent" href="#" onclick="changeOperationPage(' + (currentPage - 1) + '); return false;">Anterior</a></li>';

        var startPage = Math.max(1, currentPage - 2);
        var endPage = Math.min(totalPages, startPage + 4);

        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (var i = startPage; i <= endPage; i++) {
            var activeClass = i === currentPage ? 'active' : '';
            var activeStyle = i === currentPage ? 'style="background-color: var(--color-primary); border-color: var(--color-primary);"' : '';
            html += '<li class="page-item ' + activeClass + '"><a class="page-link border-0 rounded-2" href="#" ' + activeStyle + ' onclick="changeOperationPage(' + i + '); return false;">' + i + '</a></li>';
        }

        var nextDisabled = currentPage >= totalPages ? 'disabled' : '';
        html += '<li class="page-item ' + nextDisabled + '"><a class="page-link border-0 bg-transparent" href="#" onclick="changeOperationPage(' + (currentPage + 1) + '); return false;">Próximo</a></li>';

        list.innerHTML = html;
    }

    function changeOperationPage(page) {
        var totalPages = Math.ceil(filteredOperations.length / itemsPerPage);
        if (page < 1 || page > totalPages) return;

        currentPage = page;
        renderOperations();
    }
    window.changeOperationPage = changeOperationPage;

    // ===== RENDERIZAÇÃO =====

    function renderOperations() {
        var timeline = document.getElementById('operationsTimeline');
        if (!timeline) return;

        if (filteredOperations.length === 0) {
            var hasActiveFilters = !!filterText || filterStatus !== 'all' || filterType !== 'all' || !!filterDateStart || !!filterDateEnd;
            if (hasActiveFilters) {
                var currentKey = [filterText || '__no_text__', filterStatus, filterType, filterDateStart || '__no_start__', filterDateEnd || '__no_end__'].join('|');
                if (operationAllowEmptyNotification && lastEmptyFilterKey !== currentKey) {
                    lastEmptyFilterKey = currentKey;
                    NotificationSystem.info('Nenhum resultado encontrado com os filtros aplicados.', 'Busca Vazia');
                    operationAllowEmptyNotification = false;
                }
            }

            var emptyMsg = hasActiveFilters
                ? '<div class="text-center text-muted py-5"><i class="fas fa-search fa-2x mb-3 opacity-25"></i><p>Nenhuma operação encontrada com os filtros selecionados.</p></div>'
                : '<div class="text-center text-muted py-5"><i class="fas fa-tractor fa-2x mb-3 opacity-25"></i><p>Nenhuma operação encontrada.</p></div>';
            timeline.innerHTML = emptyMsg;
            updatePagination();
            return;
        }

        lastEmptyFilterKey = null;
        operationAllowEmptyNotification = false;

        var start = (currentPage - 1) * itemsPerPage;
        var end = start + itemsPerPage;
        var pageData = filteredOperations.slice(start, end);

        var html = '';
        var isHistoryMode = state.viewFilter !== state.currentCycle.id;

        pageData.forEach(function(op) {
            var isCompleted = op.status === 'completed';

            var statusBadge = '';
            if (isCompleted) {
                statusBadge = '<span class="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25 rounded-pill px-3 py-1 ms-2" style="font-size: 0.75rem;"><i class="fas fa-check me-1"></i>Finalizada</span>';
            } else {
                statusBadge = '<span class="badge bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25 rounded-pill px-3 py-1 ms-2" style="font-size: 0.75rem;"><i class="fas fa-clock me-1"></i>Pendente</span>';
            }

            var iconColor = isCompleted ? '#9CA3AF' : '#10B981';

            html += '<div class="timeline-item clickable" onclick="openOperationDetail(\'' + op.id + '\')">';
            html += '<div class="timeline-dot operation" style="background-color: ' + iconColor + '; box-shadow: 0 0 0 2px ' + iconColor + '"></div>';
            html += '<div class="timeline-header">';
            html += '<div>';
            html += '<div class="timeline-title">' + op.tipo + ' ' + statusBadge + '</div>';
            html += '<div class="timeline-date"><i class="fas fa-calendar-alt me-1"></i>' + FD.formatDate(op.date) + ' • ' + (op.hora || '--:--') + '</div>';
            html += '</div>';

            if (!isCompleted && !isHistoryMode) {
                html += '<button onclick="event.stopPropagation(); finalizeOperation(\'' + op.id + '\')" class="btn btn-sm btn-outline-success rounded-pill px-3 gap-2 d-flex align-items-center" title="Marcar como realizada">';
                html += '<i class="fas fa-check"></i> Finalizar';
                html += '</button>';
            }

            html += '</div>';

            html += '<div class="timeline-body">';

            if (op.tipo === 'Colheita') {
                if (op.estimativa) {
                    var estimativaStr = op.estimativa.toString();
                    if (!estimativaStr.toLowerCase().includes('sc/ha')) {
                        estimativaStr += ' sc/ha';
                    }
                    html += '<div class="detail-row"><span class="detail-label">Estimativa:</span><span class="detail-value">' + estimativaStr + '</span></div>';
                }
                if (op.umidade) {
                    var umidadeStr = op.umidade.toString();
                    if (!umidadeStr.includes('%')) {
                        umidadeStr += '%';
                    }
                    html += '<div class="detail-row"><span class="detail-label">Umidade:</span><span class="detail-value">' + umidadeStr + '</span></div>';
                }
                if (op.maquinario) {
                     html += '<div class="detail-row"><span class="detail-label">Maquinário:</span><span class="detail-value">' + op.maquinario + '</span></div>';
                }
                if (!op.estimativa && !op.umidade) {
                    html += '<div class="detail-row"><span class="detail-label">Detalhes:</span><span class="detail-value text-muted">Clique para ver mais</span></div>';
                }
            } else {
                html += '<div class="detail-row"><span class="detail-label">Produto:</span><span class="detail-value">' + (op.produto || '-') + '</span></div>';
                html += '<div class="detail-row"><span class="detail-label">Dosagem:</span><span class="detail-value">' + (op.dosagem || '-') + '</span></div>';
                html += '<div class="detail-row"><span class="detail-label">Maquinário:</span><span class="detail-value">' + (op.equipamento || op.maquinario || '-') + '</span></div>';
            }

            html += '</div>';
            html += '</div>';
        });

        timeline.innerHTML = html;

        var items = timeline.querySelectorAll('.timeline-item');
        for (var i = 0; i < items.length; i++) {
            items[i].classList.add('animate-table-row');
            items[i].style.animationDelay = (i * 0.05) + 's';
        }

        updatePagination();
    }

    // ===== DETALHES DA OPERAÇÃO (MODAL) =====

    function openOperationDetail(opId) {
        var op = operationsData.find(function(o) { return o.id === opId; });
        if (!op) return;

        var content = document.getElementById('operationDetailContent');

        var iconClass = getIcon(op.tipo);
        var color = getColor(op.tipo);

        var html = '<div class="d-flex align-items-center mb-4">';
        html += '<div class="rounded-circle d-flex align-items-center justify-content-center me-3" style="width: 48px; height: 48px; background-color: ' + color + '1A; color: ' + color + '"><i class="fas ' + iconClass + ' fa-lg"></i></div>';
        html += '<div>';
        html += '<h5 class="fw-bold mb-1">' + op.tipo + '</h5>';
        html += '<div class="text-muted small"><i class="fas fa-calendar me-1"></i>' + FD.formatDate(op.date) + ' às ' + (op.hora || '--:--') + '</div>';
        html += '</div>';
        html += '</div>';

        html += '<div class="card bg-light border-0 rounded-3 mb-4"><div class="card-body">';
        html += '<div class="row g-3">';

        html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Operador</small><span class="fw-medium">' + (op.operador || '-') + '</span></div>';
        html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Maquinário</small><span class="fw-medium">' + (op.equipamento || op.maquinario || '-') + '</span></div>';
        html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Área Trabalhada</small><span class="fw-medium">' + (op.area ? op.area + ' ha' : '-') + '</span></div>';

        if (op.tipo === 'Colheita') {
            var estimativaVal = op.estimativa || '-';
            if (estimativaVal !== '-' && !estimativaVal.toLowerCase().includes('sc/ha')) {
                estimativaVal += ' sc/ha';
            }

            html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Cultura / Variedade</small><span class="fw-medium">' + (op.produto || '-') + '</span></div>';
            html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Estimativa</small><span class="fw-medium">' + estimativaVal + '</span></div>';
            html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Umidade</small><span class="fw-medium">' + (op.umidade ? op.umidade + '%' : '-') + '</span></div>';
            html += '<div class="col-12"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Destino / Armazém</small><span class="fw-medium">' + (op.destino || '-') + '</span></div>';
        } else {
            html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Produto</small><span class="fw-medium">' + (op.produto || '-') + '</span></div>';
            html += '<div class="col-6"><small class="text-muted d-block uppercase fw-bold" style="font-size: 0.7rem;">Dosagem</small><span class="fw-medium">' + (op.dosagem || '-') + '</span></div>';
        }

        html += '</div></div></div>';

        if (op.observacoes) {
             html += '<h6 class="fw-bold small text-uppercase text-muted mb-2">Observações</h6>';
             html += '<p class="text-muted bg-white border rounded p-3 mb-0">' + op.observacoes + '</p>';
        }

        var statusColor = op.status === 'completed' ? 'success' : 'warning';
        var statusLabel = op.status === 'completed' ? 'Concluída' : 'Pendente';
        var statusIcon = op.status === 'completed' ? 'check-circle' : 'clock';

        html += '<div class="mt-4 pt-3 border-top text-end">';
        html += '<span class="badge bg-' + statusColor + ' bg-opacity-10 text-' + statusColor + ' px-3 py-2 rounded-pill"><i class="fas fa-' + statusIcon + ' me-2"></i>Status: ' + statusLabel + '</span>';
        html += '</div>';

        content.innerHTML = html;

        new bootstrap.Modal(document.getElementById('operationDetailModal')).show();
    }
    window.openOperationDetail = openOperationDetail;

    // ===== FINALIZAR OPERAÇÃO =====

    var pendingFinalizeOpId = null;
    var finalizeModal = null;

    function finalizeOperation(opId) {
        pendingFinalizeOpId = opId;

        var modalEl = document.getElementById('finalizeOperationModal');
        if (!finalizeModal) {
            finalizeModal = new bootstrap.Modal(modalEl);
        }
        finalizeModal.show();
    }

    document.getElementById('confirmFinalizeBtn').addEventListener('click', function() {
        if (!pendingFinalizeOpId) return;

        var btn = this;
        var originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processando...';

        OperationService.update(pendingFinalizeOpId, { status: 'completed' })
            .then(function() {
                if(finalizeModal) finalizeModal.hide();
                NotificationSystem.success('Operação registrada no histórico.', 'Operação Finalizada');
                loadOperations();
            })
            .catch(function(err) {
                NotificationSystem.error('Não foi possível finalizar a operação.', 'Erro ao Finalizar');
            })
            .finally(function() {
                btn.disabled = false;
                btn.innerHTML = originalText;
                pendingFinalizeOpId = null;
            });
    });

    window.finalizeOperation = finalizeOperation;

    // ===== INIT HOOKS =====

    var opTab = document.getElementById('operations-tab');
    if (opTab) {
        opTab.addEventListener('shown.bs.tab', function() {
            loadOperations();
        });
    }

    // ===== REGISTRO NO NAMESPACE =====

    FD.loadOperations = loadOperations;

})();
