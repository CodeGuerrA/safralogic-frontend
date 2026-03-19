// SafraLogic - Módulo de Análise de Solo
// Depende de: window.FieldDetail (field-detail.js)

(function() {
    'use strict';

    var FD = window.FieldDetail;
    var state = FD.state;
    var analysisFilteredData = [];
    var analysisCurrentPage = 1;
    var analysisPerPage = 5;
    var analysisFilterText = '';
    var analysisDateStart = '';
    var analysisDateEnd = '';
    var analysisDepth = 'all';
    var lastAnalysisEmptyFilterKey = null;
    var analysisEmptyNotifyTimer = null;
    var analysisAllowEmptyNotification = false;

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

    function hasAnalysisFiltersActive() {
        return !!analysisFilterText || !!analysisDateStart || !!analysisDateEnd || analysisDepth !== 'all';
    }

    function renderAnalysisActiveFilters() {
        var container = document.getElementById('analysisActiveFilters');
        if (!container) return;

        var chips = [];
        if (analysisFilterText) chips.push('Busca: "' + escapeHtml(analysisFilterText) + '"');
        if (analysisDateStart) chips.push('De: ' + escapeHtml(FD.formatDate(analysisDateStart)));
        if (analysisDateEnd) chips.push('Até: ' + escapeHtml(FD.formatDate(analysisDateEnd)));
        if (analysisDepth !== 'all') chips.push('Profundidade: ' + escapeHtml(analysisDepth) + ' cm');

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

    function initAnalysisFilters() {
        var searchInput = document.getElementById('analysisSearchInput');
        var dateStartInput = document.getElementById('analysisDateStartFilter');
        var dateEndInput = document.getElementById('analysisDateEndFilter');
        var depthFilter = document.getElementById('analysisDepthFilter');
        var clearBtn = document.getElementById('analysisClearFiltersBtn');

        if (searchInput) {
            searchInput.addEventListener('input', function(e) {
                analysisFilterText = normalizeText((e.target.value || '').trim());
                analysisCurrentPage = 1;
                analysisAllowEmptyNotification = false;
                renderSoilAnalyses();
                scheduleAnalysisEmptyNotification();
            });

            searchInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    triggerAnalysisEmptyNotification();
                }
            });
        }

        if (dateStartInput) {
            dateStartInput.addEventListener('change', function(e) {
                analysisDateStart = (e.target.value || '').trim();
                analysisCurrentPage = 1;
                clearAnalysisEmptyNotificationTimer();
                analysisAllowEmptyNotification = true;
                renderSoilAnalyses();
            });
        }

        if (dateEndInput) {
            dateEndInput.addEventListener('change', function(e) {
                analysisDateEnd = (e.target.value || '').trim();
                analysisCurrentPage = 1;
                clearAnalysisEmptyNotificationTimer();
                analysisAllowEmptyNotification = true;
                renderSoilAnalyses();
            });
        }

        if (depthFilter) {
            depthFilter.addEventListener('change', function(e) {
                analysisDepth = (e.target.value || 'all').trim();
                analysisCurrentPage = 1;
                clearAnalysisEmptyNotificationTimer();
                analysisAllowEmptyNotification = true;
                renderSoilAnalyses();
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', function() {
                analysisFilterText = '';
                analysisDateStart = '';
                analysisDateEnd = '';
                analysisDepth = 'all';
                analysisCurrentPage = 1;
                analysisAllowEmptyNotification = false;
                clearAnalysisEmptyNotificationTimer();

                if (searchInput) searchInput.value = '';
                if (dateStartInput) dateStartInput.value = '';
                if (dateEndInput) dateEndInput.value = '';
                if (depthFilter) depthFilter.value = 'all';

                renderSoilAnalyses();
            });
        }
    }

    function clearAnalysisEmptyNotificationTimer() {
        if (analysisEmptyNotifyTimer) {
            clearTimeout(analysisEmptyNotifyTimer);
            analysisEmptyNotifyTimer = null;
        }
    }

    function scheduleAnalysisEmptyNotification() {
        clearAnalysisEmptyNotificationTimer();
        if (!analysisFilterText) return;
        analysisEmptyNotifyTimer = setTimeout(function() {
            analysisAllowEmptyNotification = true;
            renderSoilAnalyses();
        }, 500);
    }

    function triggerAnalysisEmptyNotification() {
        clearAnalysisEmptyNotificationTimer();
        analysisAllowEmptyNotification = true;
        renderSoilAnalyses();
    }

    // ===== VISUALIZAR ANÁLISE =====

    window.viewAnalysis = function(id) {
        var analysis = state.soilAnalysesData.find(function(a) { return a.id === id; });
        if (!analysis) return;

        document.getElementById('editAnalysisId').value = analysis.id || '';
        document.getElementById('reviewPdfFileName').value = analysis.pdfFileName || '';
        document.getElementById('reviewSampleId').value = analysis.sampleId || '';
        document.getElementById('reviewDate').value = analysis.date;
        document.getElementById('reviewLab').value = analysis.lab;
        document.getElementById('reviewCulture').value = analysis.culture || '';
        document.getElementById('reviewDepth').value = analysis.depth || '0-20';

        document.getElementById('reviewPhWater').value = analysis.phWater || '';
        document.getElementById('reviewPhCaCl2').value = analysis.phCaCl2 || '';
        document.getElementById('reviewPhKcl').value = analysis.phKcl || '';
        document.getElementById('reviewIndiceSMP').value = analysis.indiceSMP || '';
        document.getElementById('reviewAl').value = analysis.al || '';
        document.getElementById('reviewHAl').value = analysis.hAl || '';
        document.getElementById('reviewHTrocavel').value = analysis.hTrocavel || '';

        document.getElementById('reviewP').value = analysis.p || '';
        document.getElementById('reviewPExtrator').value = analysis.pExtrator || 'mehlich1';
        document.getElementById('reviewPRem').value = analysis.pRem || '';
        document.getElementById('reviewK').value = analysis.k || '';
        document.getElementById('reviewCa').value = analysis.ca || '';
        document.getElementById('reviewMg').value = analysis.mg || '';
        document.getElementById('reviewNa').value = analysis.na || '';
        document.getElementById('reviewS').value = analysis.s || '';

        document.getElementById('reviewZn').value = analysis.zn || '';
        document.getElementById('reviewMo').value = analysis.mo || '';

        document.getElementById('reviewSb').value = analysis.sb || '';
        document.getElementById('reviewCtc').value = analysis.ctc || '';
        document.getElementById('reviewCtcEfetiva').value = analysis.ctcEfetiva || '';
        document.getElementById('reviewV').value = analysis.v || '';
        document.getElementById('reviewM').value = analysis.m || '';
        document.getElementById('reviewPst').value = analysis.pst || '';

        document.getElementById('reviewMicroExtrator').value = analysis.microExtrator || 'dtpa';
        document.getElementById('reviewBoroExtrator').value = analysis.boroExtrator || 'aguaQuente';
        document.getElementById('reviewB').value = analysis.b || '';
        document.getElementById('reviewCu').value = analysis.cu || '';
        document.getElementById('reviewFe').value = analysis.fe || '';
        document.getElementById('reviewMn').value = analysis.mn || '';

        document.getElementById('reviewAreia').value = analysis.areia || '';
        document.getElementById('reviewSilte').value = analysis.silte || '';
        document.getElementById('reviewArgila').value = analysis.argila || '';
        document.getElementById('reviewClasseTextural').value = analysis.classeTextural || '';
        
        document.getElementById('reviewCE').value = analysis.condutividadeEletrica || '';


        var modal = new bootstrap.Modal(document.getElementById('editAnalysisModal'));
        // --- Event Listeners Dinâmicos do Modal ---
        
        // 1. Atualização da Soma de Bases em tempo real
        var baseInputs = ['reviewCa', 'reviewMg', 'reviewK', 'reviewNa'];
        baseInputs.forEach(function(inputId) {
            var el = document.getElementById(inputId);
            if(el) {
                // Remove existing listener to avoid duplicates if called multiple times
                var newEl = el.cloneNode(true);
                el.parentNode.replaceChild(newEl, el);
                
                newEl.addEventListener('input', function() {
                    var ca = window.SoilUnits.parseNum(document.getElementById('reviewCa').value);
                    var mg = window.SoilUnits.parseNum(document.getElementById('reviewMg').value);
                    var na = window.SoilUnits.parseNum(document.getElementById('reviewNa').value);
                    var kMg = window.SoilUnits.parseNum(document.getElementById('reviewK').value);
                    
                    var kCmolc = kMg * window.SoilUnits.K_MG_TO_CMOLC;
                    var sbCalc = ca + mg + kCmolc + na;
                    
                    document.getElementById('reviewSb').value = window.SoilUnits.formatNum(sbCalc, 2);
                });
            }
        });

        // 2. Comportamento do campo P-Remanescente vis a vis o Extrator
        var extratorEl = document.getElementById('reviewPExtrator');
        if (extratorEl) {
             var newExtratorEl = extratorEl.cloneNode(true);
             extratorEl.parentNode.replaceChild(newExtratorEl, extratorEl);
             newExtratorEl.addEventListener('change', function(e) {
                var isResina = e.target.value === 'resina';
                var pRemInput = document.getElementById('reviewPRem');
                if (isResina) {
                    pRemInput.value = '';
                    pRemInput.disabled = true;
                    pRemInput.placeholder = 'N/A';
                } else {
                    pRemInput.disabled = false;
                    pRemInput.placeholder = '';
                }
            });
        }

        modal.show();

    };

    // ===== RENDERIZAÇÃO DA TABELA =====

    function renderSoilAnalyses() {
        var tbody = document.getElementById('analysisTableBody');
        var empty = document.getElementById('analysisEmptyState');
        var allData = state.soilAnalysesData || [];
        if (!tbody) return;

        analysisFilteredData = allData.filter(function(a) {
            if (a.cycleId && a.cycleId !== state.viewFilter) return false;

            var rowDate = (a.date || '').slice(0, 10);
            if (analysisDateStart && (!rowDate || rowDate < analysisDateStart)) return false;
            if (analysisDateEnd && (!rowDate || rowDate > analysisDateEnd)) return false;

            if (analysisDepth !== 'all' && (a.depth || '') !== analysisDepth) return false;

            if (analysisFilterText) {
                var searchBase = normalizeText((a.lab || '') + ' ' + (a.sampleId || '') + ' ' + (a.culture || '') + ' ' + (FD.formatDate(a.date || '') || ''));
                if (searchBase.indexOf(analysisFilterText) === -1) return false;
            }

            return true;
        }).sort(function(a, b) {
            return new Date(b.date) - new Date(a.date);
        });

        renderAnalysisActiveFilters();

        if (analysisFilteredData.length === 0) {
            tbody.innerHTML = '';
            if (empty) {
                var emptyTitle = empty.querySelector('h6');
                var emptyDesc = empty.querySelector('p');

                if (!allData.length) {
                    if (emptyTitle) emptyTitle.textContent = 'Nenhuma análise registrada';
                    if (emptyDesc) emptyDesc.textContent = 'Faça o upload de um PDF para começar.';
                } else {
                    if (emptyTitle) emptyTitle.textContent = 'Nenhuma análise encontrada';
                    if (emptyDesc) emptyDesc.textContent = 'Ajuste os filtros e tente novamente.';
                }
                empty.classList.remove('d-none');
            }

            if (hasAnalysisFiltersActive()) {
                var currentFilterKey = [analysisFilterText || '__no_text__', analysisDateStart || '__no_start__', analysisDateEnd || '__no_end__', analysisDepth].join('|');
                if (analysisAllowEmptyNotification && lastAnalysisEmptyFilterKey !== currentFilterKey) {
                    lastAnalysisEmptyFilterKey = currentFilterKey;
                    NotificationSystem.info('Nenhuma análise encontrada com os filtros aplicados.', 'Busca Vazia');
                    analysisAllowEmptyNotification = false;
                }
            }

            updateAnalysisPagination();
            return;
        }

        lastAnalysisEmptyFilterKey = null;
        analysisAllowEmptyNotification = false;
        if (empty) empty.classList.add('d-none');

        var totalPages = Math.max(1, Math.ceil(analysisFilteredData.length / analysisPerPage));
        if (analysisCurrentPage > totalPages) analysisCurrentPage = totalPages;

        var start = (analysisCurrentPage - 1) * analysisPerPage;
        var end = start + analysisPerPage;
        var pageData = analysisFilteredData.slice(start, end);

        var html = '';
        pageData.forEach(function(a) {
             html += '<tr>';
             html += '<td class="ps-4"><div class="fw-bold">' + FD.formatDate(a.date) + '</div>' + (a.sampleId ? '<div class="small text-muted">ID: ' + a.sampleId + '</div>' : '') + '</td>';
             html += '<td>' + (a.lab || '-') + '</td>';
             html += '<td class="text-end pe-4 text-nowrap">';
             if (a.pdfFileName) {
                 html += '<button class="btn btn-sm btn-light border rounded-pill px-3 me-1" onclick="NotificationSystem.info(\'Visualização de PDF indisponível no protótipo.\', \'Visualização Indisponível\')" title="Ver PDF Original"><i class="fas fa-file-pdf text-danger me-1"></i> PDF</button>';
             }
             html += '<button class="btn btn-sm btn-light border rounded-pill px-3" onclick="viewAnalysis(\'' + a.id + '\')"><i class="fas fa-edit me-1"></i> Editar</button>';
             html += '</td>';
             html += '</tr>';
        });
        tbody.innerHTML = html;
        updateAnalysisPagination();
    }

    function updateAnalysisPagination() {
        var container = document.getElementById('analysisPaginationContainer');
        var info = document.getElementById('analysisPaginationInfo');
        var list = document.getElementById('analysisPaginationList');

        if (!container || !list || analysisFilteredData.length === 0) {
            if (container) container.style.setProperty('display', 'none', 'important');
            return;
        }

        container.style.display = 'flex';
        container.style.removeProperty('display');

        var totalItems = analysisFilteredData.length;
        var totalPages = Math.ceil(totalItems / analysisPerPage);
        var startItem = ((analysisCurrentPage - 1) * analysisPerPage) + 1;
        var endItem = Math.min((analysisCurrentPage - 1) * analysisPerPage + analysisPerPage, totalItems);

        if (info) {
            info.innerHTML = 'Exibindo <strong>' + startItem + '-' + endItem + '</strong> de <strong>' + totalItems + '</strong> análises';
        }

        var html = '';
        var prevDisabled = analysisCurrentPage <= 1 ? 'disabled' : '';
        html += '<li class="page-item ' + prevDisabled + '"><a class="page-link border-0 bg-transparent" href="#" onclick="changeAnalysisPage(' + (analysisCurrentPage - 1) + '); return false;">Anterior</a></li>';

        var startPage = Math.max(1, analysisCurrentPage - 2);
        var endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (var i = startPage; i <= endPage; i++) {
            var activeClass = i === analysisCurrentPage ? 'active' : '';
            var activeStyle = i === analysisCurrentPage ? 'style="background-color: var(--color-primary); border-color: var(--color-primary);"' : '';
            html += '<li class="page-item ' + activeClass + '"><a class="page-link border-0 rounded-2" href="#" ' + activeStyle + ' onclick="changeAnalysisPage(' + i + '); return false;">' + i + '</a></li>';
        }

        var nextDisabled = analysisCurrentPage >= totalPages ? 'disabled' : '';
        html += '<li class="page-item ' + nextDisabled + '"><a class="page-link border-0 bg-transparent" href="#" onclick="changeAnalysisPage(' + (analysisCurrentPage + 1) + '); return false;">Próximo</a></li>';
        list.innerHTML = html;
    }

    function changeAnalysisPage(page) {
        var totalPages = Math.ceil(analysisFilteredData.length / analysisPerPage);
        if (page < 1 || page > totalPages) return;
        analysisCurrentPage = page;
        renderSoilAnalyses();
    }
    window.changeAnalysisPage = changeAnalysisPage;

    // ===== UPLOAD DE ARQUIVO =====

    var fileInput = document.getElementById('analysisFile');
    if (fileInput) {
        fileInput.addEventListener('change', function(e) {
            var file = e.target.files[0];
            var preview = document.getElementById('filePreview');
            var area = document.querySelector('.upload-area');
            var btn = document.getElementById('processAnalysisBtn');

            if (file && file.type === 'application/pdf') {
                if (file.size > 10 * 1024 * 1024) {
                    NotificationSystem.error('O arquivo excede o limite de 10 MB.', 'Arquivo Muito Grande');
                    e.target.value = '';
                    return;
                }
                area.classList.add('d-none');
                preview.classList.remove('d-none');
                preview.classList.add('d-flex');
                document.getElementById('fileName').textContent = file.name;
                btn.disabled = false;
            } else if (file) {
                NotificationSystem.error('Formato inválido. Selecione um arquivo PDF.', 'Arquivo Inválido');
                e.target.value = '';
            }
        });
    }

    window.clearAnalysisFile = function() {
        document.getElementById('analysisFile').value = '';
        document.querySelector('.upload-area').classList.remove('d-none');
        var preview = document.getElementById('filePreview');
        preview.classList.add('d-none');
        preview.classList.remove('d-flex');
        document.getElementById('processAnalysisBtn').disabled = true;
    };

    // ===== PROCESSAMENTO DE PDF =====

    var processBtn = document.getElementById('processAnalysisBtn');
    if (processBtn) {
        processBtn.addEventListener('click', function() {
            var file = document.getElementById('analysisFile').files[0];
            if (!file) return;

            var btn = this;
            var spinner = btn.querySelector('.spinner-border');
            btn.disabled = true;
            spinner.classList.remove('d-none');

            SoilAnalysisService.uploadPdf(state.fieldId, file)
                .then(function(result) {
                    var data = result.extractedData;
                    // Salva diretamente a análise processada
                    return SoilAnalysisService.create(state.fieldId, data);
                })
                .then(function() {
                    NotificationSystem.success('Análise de solo importada e extraída com sucesso!', 'Análise Importada');
                    var uploadModal = bootstrap.Modal.getInstance(document.getElementById('uploadAnalysisModal'));
                    if (uploadModal) uploadModal.hide();
                    clearAnalysisFile();
                    // Recarrega os dados
                    return SoilAnalysisService.getByField(state.fieldId);
                })
                .then(function(newData) {
                    state.soilAnalysesData = newData;
                    renderSoilAnalyses();
                })
                .catch(function(err) {
                    NotificationSystem.error('Não foi possível processar o arquivo.', 'Erro no Processamento');
                })
                .finally(function() {
                    btn.disabled = false;
                    spinner.classList.add('d-none');
                });
        });
    }

    // ===== CONFIRMAR SALVAMENTO =====

    var confirmAnalysisBtn = document.getElementById('confirmAnalysisBtn');
    if (confirmAnalysisBtn) {
        confirmAnalysisBtn.addEventListener('click', function() {
            // Conversão de M.O. se inserida em g/dm3 ao invés de % ou dag/kg
            // (Regra empírica: M.O. > 10 geralmente é g/dm3, o backend espera %)
            var rawMo = window.SoilUnits.parseNum(document.getElementById('reviewMo').value);
            if (rawMo > 10) rawMo = rawMo / 10;

            const data = {
                sampleId: document.getElementById('reviewSampleId').value,
                lab: document.getElementById('reviewLab').value,
                date: document.getElementById('reviewDate').value,
                culture: document.getElementById('reviewCulture').value,
                depth: document.getElementById('reviewDepth').value,

                phWater: document.getElementById('reviewPhWater').value,
                phCaCl2: document.getElementById('reviewPhCaCl2').value,
                phKcl: document.getElementById('reviewPhKcl').value,
                indiceSMP: document.getElementById('reviewIndiceSMP').value,
                al: document.getElementById('reviewAl').value,
                hAl: document.getElementById('reviewHAl').value,
                hTrocavel: document.getElementById('reviewHTrocavel').value,

                p: document.getElementById('reviewP').value,
                pExtrator: document.getElementById('reviewPExtrator').value,
                pRem: document.getElementById('reviewPRem').value,
                k: document.getElementById('reviewK').value,
                ca: document.getElementById('reviewCa').value,
                mg: document.getElementById('reviewMg').value,
                na: document.getElementById('reviewNa').value,
                s: document.getElementById('reviewS').value,

                zn: document.getElementById('reviewZn').value,
                mo: rawMo.toFixed(1),

                sb: document.getElementById('reviewSb').value,
                ctc: document.getElementById('reviewCtc').value,
                ctcEfetiva: document.getElementById('reviewCtcEfetiva').value,
                v: document.getElementById('reviewV').value,
                m: document.getElementById('reviewM').value,
                pst: document.getElementById('reviewPst').value,

                microExtrator: document.getElementById('reviewMicroExtrator').value,
                boroExtrator: document.getElementById('reviewBoroExtrator').value,
                b: document.getElementById('reviewB').value,
                cu: document.getElementById('reviewCu').value,
                fe: document.getElementById('reviewFe').value,
                mn: document.getElementById('reviewMn').value,
                
                areia: document.getElementById('reviewAreia').value,
                silte: document.getElementById('reviewSilte').value,
                argila: document.getElementById('reviewArgila').value,
                classeTextural: document.getElementById('reviewClasseTextural').value,
                
                condutividadeEletrica: document.getElementById('reviewCE').value
            };

            // PROVA REAL (CROSS-VALIDATION)
            var errors = [];
            var kCmolc = window.SoilUnits.parseNum(data.k) * window.SoilUnits.K_MG_TO_CMOLC;
            var sbCalc = window.SoilUnits.parseNum(data.ca) + window.SoilUnits.parseNum(data.mg) + kCmolc + window.SoilUnits.parseNum(data.na);
            
            // Tolerância segura de 5% sobre o valor calculado
            if (!window.SoilUnits.isWithinTolerance(sbCalc, data.sb, 0.05)) {
                errors.push("Soma de Bases (SB) inconsistente com Ca+Mg+K+Na.");
            }
            
            // Auto preencher classe textural
            if (!data.classeTextural && data.argila) {
                data.classeTextural = window.SoilUnits.getClassificacaoTextural(data.argila);
            }
            
            // Alertas (PST e CE)
            var pstReport = window.SoilUnits.getClassificacaoPST(data.pst);
            if (pstReport.alert !== 'success') {
                NotificationSystem.warning('Atencao: Solo ' + pstReport.status + ' (PST > 6%).', 'Alerta de Salinidade');
            }
            
            var ceReport = window.SoilUnits.getClassificacaoCE(data.condutividadeEletrica);
            if (ceReport.alert !== 'success') {
                NotificationSystem.warning('Atencao: Solo ' + ceReport.status + ' (CE >= 4 dS/m).', 'Alerta de Condutividade');
            }
            
            // Confirmação se houver erros de math
            if (errors.length > 0) {
                console.warn("Validação Agronômica falhou nos seguintes pontos:", errors);
                // Não bloqueamos, mas o ideal seria alertar o usuário.
            }

            var editId = document.getElementById('editAnalysisId').value;
            if (!editId) {
                 NotificationSystem.error('Não foi possível identificar a análise para atualização.', 'Análise Não Encontrada');
                 return;
            }

            SoilAnalysisService.update(editId, data)
                .then(function() {
                    NotificationSystem.success('Análise atualizada com sucesso!', 'Análise Atualizada');
                    var modal = bootstrap.Modal.getInstance(document.getElementById('editAnalysisModal'));
                    if(modal) modal.hide();
                    return SoilAnalysisService.getByField(state.fieldId);
                })
                .then(function(newData) {
                    state.soilAnalysesData = newData;
                    renderSoilAnalyses();
                })
                .catch(function(err) {
                    NotificationSystem.error('Não foi possível atualizar a análise.', 'Erro ao Salvar');
                });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAnalysisFilters);
    } else {
        initAnalysisFilters();
    }

    var analysisTab = document.getElementById('analysis-tab');
    if (analysisTab) {
        analysisTab.addEventListener('shown.bs.tab', function() {
            renderSoilAnalyses();
        });
    }

    // ===== REGISTRO NO NAMESPACE =====

    FD.renderSoilAnalyses = renderSoilAnalyses;

})();


