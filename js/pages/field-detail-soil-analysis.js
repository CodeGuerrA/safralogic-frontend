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

    function formatDateTime(value) {
        if (!value) return '-';
        var d = String(value).slice(0, 10).split('-');
        return d.length === 3 ? d[2] + '-' + d[1] + '-' + d[0] : value;
    }

    function hasAnalysisFiltersActive() {
        return !!analysisFilterText || !!analysisDateStart || !!analysisDateEnd;
    }

    function renderAnalysisActiveFilters() {
        var container = document.getElementById('analysisActiveFilters');
        if (!container) return;

        var chips = [];
        if (analysisFilterText) chips.push('Busca: "' + escapeHtml(analysisFilterText) + '"');
        if (analysisDateStart) chips.push('De: ' + escapeHtml(analysisDateStart));
        if (analysisDateEnd) chips.push('Até: ' + escapeHtml(analysisDateEnd));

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

        if (clearBtn) {
            clearBtn.addEventListener('click', function() {
                analysisFilterText = '';
                analysisDateStart = '';
                analysisDateEnd = '';
                analysisCurrentPage = 1;
                analysisAllowEmptyNotification = false;
                clearAnalysisEmptyNotificationTimer();

                if (searchInput) searchInput.value = '';
                if (dateStartInput) dateStartInput.value = '';
                if (dateEndInput) dateEndInput.value = '';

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

    // ===== DELETAR ANÁLISE =====

    window.deleteAnalysis = function(id) {
        NotificationSystem.confirm({
            title: 'Excluir Análise',
            message: 'Esta análise de solo e o PDF armazenado serão removidos permanentemente.',
            confirmText: 'Excluir',
            confirmClass: 'btn-danger',
            onConfirm: function() {
                SoilAnalysisService.delete(id)
                    .then(function() {
                        NotificationSystem.success('Análise excluída com sucesso.', 'Análise Excluída');
                        return SoilAnalysisService.getByField(state.fieldId);
                    })
                    .then(function(newData) {
                        state.soilAnalysesData = newData;
                        renderSoilAnalyses();
                    })
                    .catch(function() {
                        NotificationSystem.error('Não foi possível excluir a análise.', 'Erro ao Excluir');
                    });
            }
        });
    };

    // ===== RENDERIZAÇÃO DA TABELA =====

    function renderSoilAnalyses() {
        var tbody = document.getElementById('analysisTableBody');
        var empty = document.getElementById('analysisEmptyState');
        var allData = state.soilAnalysesData || [];
        if (!tbody) return;

        analysisFilteredData = allData.filter(function(a) {
            var rowDate = formatDateTime(a.createdAt);
            if (analysisDateStart && (!rowDate || rowDate < analysisDateStart)) return false;
            if (analysisDateEnd && (!rowDate || rowDate > analysisDateEnd)) return false;

            if (analysisFilterText) {
                var searchBase = normalizeText(a.fileName || '');
                if (searchBase.indexOf(analysisFilterText) === -1) return false;
            }

            return true;
        }).sort(function(a, b) {
            return new Date(b.createdAt) - new Date(a.createdAt);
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
                var currentFilterKey = [analysisFilterText || '__no_text__', analysisDateStart || '__no_start__', analysisDateEnd || '__no_end__'].join('|');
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
            var pdfUrl = SoilAnalysisService.getPdfUrl(a.objectKey);
            html += '<tr style="cursor:pointer;" onclick="previewAnalysisPdf(\'' + escapeHtml(pdfUrl) + '\', \'' + escapeHtml(a.fileName || 'analise.pdf') + '\')">';
            html += '<td class="ps-4"><div class="fw-bold">' + escapeHtml(formatDateTime(a.createdAt)) + '</div></td>';
            html += '<td><i class="fas fa-file-pdf text-danger me-2"></i>' + escapeHtml(a.fileName || '-') + '</td>';
            html += '<td class="text-end pe-4 text-nowrap">';
            html += '<button class="btn btn-sm btn-light border rounded-pill px-2 me-1" onclick="event.stopPropagation(); downloadAnalysisPdf(\'' + escapeHtml(pdfUrl) + '\', \'' + escapeHtml(a.fileName || 'analise.pdf') + '\')" title="Baixar PDF"><i class="fas fa-download text-success"></i></button>';
            html += '<button class="btn btn-sm btn-light border rounded-pill px-2" onclick="event.stopPropagation(); deleteAnalysis(' + a.id + ')" title="Excluir"><i class="fas fa-trash text-danger"></i></button>';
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
        if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);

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

    // ===== UPLOAD REAL PARA O BACKEND =====

    var processBtn = document.getElementById('processAnalysisBtn');
    if (processBtn) {
        processBtn.addEventListener('click', function() {
            var file = document.getElementById('analysisFile').files[0];
            if (!file) return;

            var btn = this;
            var spinner = btn.querySelector('.spinner-border');
            btn.disabled = true;
            if (spinner) spinner.classList.remove('d-none');

            SoilAnalysisService.uploadPdf(state.fieldId, file)
                .then(function() {
                    NotificationSystem.success('Análise de solo enviada com sucesso!', 'Upload Concluído');
                    var uploadModal = bootstrap.Modal.getInstance(document.getElementById('uploadAnalysisModal'));
                    if (uploadModal) uploadModal.hide();
                    clearAnalysisFile();
                    return SoilAnalysisService.getByField(state.fieldId);
                })
                .then(function(newData) {
                    state.soilAnalysesData = newData;
                    renderSoilAnalyses();
                })
                .catch(function() {
                    NotificationSystem.error('Não foi possível enviar o arquivo. Verifique se é um PDF válido.', 'Erro no Upload');
                })
                .finally(function() {
                    btn.disabled = false;
                    if (spinner) spinner.classList.add('d-none');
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

    // ===== PREVIEW DE PDF =====

    var pdfPreviewModal = null;
    var pdfPreviewState = { url: '', fileName: '', objectUrl: '', requestId: 0 };

    /**
     * Abre o laudo em um modal, sem tirar o usuário da tabela.
     *
     * O PDF NÃO pode ser embutido pela URL do backend: o Spring Security responde
     * `X-Frame-Options: DENY` em toda requisição, e o browser recusa renderizar
     * isso em iframe (o modal fica em branco, embora a mesma URL abra em aba nova).
     * Por isso o arquivo é baixado como Blob e exibido por um `blob:` URL, que é
     * same-origin da página e escapa do X-Frame-Options — mesmo padrão do orqobras.
     */
    window.previewAnalysisPdf = function(url, fileName) {
        var modalEl = document.getElementById('soilAnalysisPdfModal');
        var frame = document.getElementById('soilAnalysisPdfFrame');
        if (!modalEl || !frame) return;

        pdfPreviewState.url = url;
        pdfPreviewState.fileName = fileName || 'analise.pdf';

        var title = document.getElementById('soilAnalysisPdfTitle');
        if (title) title.textContent = pdfPreviewState.fileName;

        if (!pdfPreviewModal) {
            pdfPreviewModal = new bootstrap.Modal(modalEl);
            bindPdfPreviewControls(modalEl, frame);
        }
        pdfPreviewModal.show();
        loadPdfPreview(url, frame);
    };

    function loadPdfPreview(url, frame) {
        // Invalida qualquer requisição em voo: sem isto, clicar numa linha e depois
        // em outra pode fazer a resposta antiga chegar por último e exibir o laudo
        // errado sob o título certo.
        var requestId = ++pdfPreviewState.requestId;

        setPdfPreviewState('loading', frame);
        releasePdfObjectUrl(frame);

        fetch(url)
            .then(function(res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.blob();
            })
            .then(function(blob) {
                if (requestId !== pdfPreviewState.requestId) return;
                pdfPreviewState.objectUrl = URL.createObjectURL(blob);
                frame.src = pdfPreviewState.objectUrl;
                setPdfPreviewState('ready', frame);
            })
            .catch(function() {
                if (requestId !== pdfPreviewState.requestId) return;
                setPdfPreviewState('error', frame);
            });
    }

    /** Alterna carregando / pronto / erro dentro do corpo do modal. */
    function setPdfPreviewState(state, frame) {
        var loading = document.getElementById('soilAnalysisPdfLoading');
        var error = document.getElementById('soilAnalysisPdfError');
        if (loading) loading.classList.toggle('d-none', state !== 'loading');
        if (error) error.classList.toggle('d-none', state !== 'error');
        if (frame) frame.classList.toggle('d-none', state !== 'ready');
    }

    /** Libera o blob da memória; o iframe sai do blob ANTES da revogação. */
    function releasePdfObjectUrl(frame) {
        if (!pdfPreviewState.objectUrl) return;
        if (frame) frame.src = 'about:blank';
        URL.revokeObjectURL(pdfPreviewState.objectUrl);
        pdfPreviewState.objectUrl = '';
    }

    function bindPdfPreviewControls(modalEl, frame) {
        modalEl.addEventListener('hidden.bs.modal', function() {
            pdfPreviewState.requestId++;
            releasePdfObjectUrl(frame);
            frame.src = 'about:blank';
        });

        var openTabBtn = document.getElementById('soilAnalysisPdfOpenTabBtn');
        if (openTabBtn) {
            openTabBtn.addEventListener('click', function() {
                window.open(pdfPreviewState.url, '_blank');
            });
        }

        var downloadBtn = document.getElementById('soilAnalysisPdfDownloadBtn');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', function() {
                window.downloadAnalysisPdf(pdfPreviewState.url, pdfPreviewState.fileName);
            });
        }
    }

    // ===== DOWNLOAD DE PDF =====

    window.downloadAnalysisPdf = function(url, fileName) {
        fetch(url)
            .then(function(res) {
                if (!res.ok) throw new Error('Erro ao baixar PDF');
                return res.blob();
            })
            .then(function(blob) {
                var a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = fileName;
                a.click();
                URL.revokeObjectURL(a.href);
            })
            .catch(function() {
                NotificationSystem.error('Não foi possível baixar o arquivo.', 'Erro no Download');
            });
    };

    // ===== REGISTRO NO NAMESPACE =====

    FD.renderSoilAnalyses = renderSoilAnalyses;

})();
