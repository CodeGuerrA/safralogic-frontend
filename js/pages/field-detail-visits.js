// SafraLogic - Módulo de Visitas Técnicas
// Depende de: window.FieldDetail (field-detail.js)

(function() {
    'use strict';

    var FD = window.FieldDetail;
    var state = FD.state;

    var MAX_VISIT_PHOTOS = 8;
    var MAX_PHOTO_SIZE_BYTES = 4 * 1024 * 1024; // 4MB
    var ALLOWED_PHOTO_TYPES = {
        'image/jpeg': true,
        'image/png': true,
        'image/webp': true
    };

    var visitPhotoUploadArea = document.getElementById('visitPhotoUploadArea');
    var visitPhotoAddBtn = document.getElementById('visitPhotoAddBtn');
    var visitPhotoInput = document.getElementById('visitPhotoInput');
    var visitPhotoPreview = document.getElementById('visitPhotoPreview');
    var visitPhotoReadonly = false;
    var draftVisitPhotos = [];

    var lightboxModalEl = document.getElementById('visitPhotoLightboxModal');
    var lightboxImageEl = document.getElementById('visitPhotoLightboxImage');
    var lightboxTitleEl = document.getElementById('visitPhotoLightboxTitle');
    var lightboxMetaEl = document.getElementById('visitPhotoLightboxMeta');
    var lightboxPrevBtn = document.getElementById('visitPhotoPrevBtn');
    var lightboxNextBtn = document.getElementById('visitPhotoNextBtn');
    var lightboxModal = null;
    var lightboxState = {
        photos: [],
        index: 0,
        title: 'Evidencia Fotografica'
    };

    // ===== MODAL DE NOVA VISITA =====

    document.getElementById('newVisitModal').addEventListener('show.bs.modal', function() {
        var deleteBtnOnOpen = document.getElementById('visitDeleteBtn');
        if (!state.visitEditMode) {
            document.getElementById('visitModalTitle').textContent = 'Iniciar Visita Técnica';
            document.getElementById('visitModalSubmitText').textContent = 'Finalizar Visita';
            document.getElementById('visitModalSubmitText').parentElement.style.display = 'inline-block';
            document.getElementById('newVisitModal').querySelectorAll('input, select, textarea').forEach(function(el) {
                if (el.id !== 'visitTimeStart' && el.id !== 'visitDateEnd' && el.id !== 'visitTimeEnd') el.disabled = false;
            });
            var now = new Date();
            document.getElementById('visitTitle').value = '';
            document.getElementById('visitDate').value = now.toISOString().split('T')[0];
            document.getElementById('visitTimeStart').value = now.toTimeString().slice(0, 5);
            document.getElementById('visitDateEnd').value = '';
            document.getElementById('visitTimeEnd').value = '';
            document.getElementById('visitDiagnostico').value = '';
            document.getElementById('visitActivities').value = '';
            document.getElementById('visitNextSteps').value = '';
            clearDiagnostics();
            draftVisitPhotos = [];
            renderPhotoPreviewGrid(false);
            setPhotoUploadReadonly(false);
            clearPhotoInput();
            if (deleteBtnOnOpen) deleteBtnOnOpen.classList.add('d-none');
        }
    });

    document.getElementById('newVisitModal').addEventListener('hidden.bs.modal', function() {
        state.visitEditMode = false;
        state.editingVisitId = null;
        state.editingVisitIndex = null;
        visitPhotoReadonly = false;
        clearPhotoInput();
    });

    // ===== COMPONENTE DE DIAGNÓSTICO =====

    var diagnosticDatabase = [];
    var selectedDiagnostics = [];

    CatalogService.getAll().then(function(data) {
        diagnosticDatabase = data;
    });

    var searchInput = document.getElementById('diagnosticSearch');
    var dropdown = document.getElementById('diagnosticDropdown');
    var chipsContainer = document.getElementById('diagnosticChips');

    var categoryLabels = { praga: 'Pragas', doenca: 'Doenças', deficiencia: 'Deficiências Nutricionais' };

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeAttr(str) {
        return escapeHtml(str);
    }

    function formatTimeOnly(timeStr) {
        if (!timeStr) return '';
        var parts = timeStr.split(':');
        if (parts.length < 2) return timeStr;
        return parts[0].padStart(2, '0') + ':' + parts[1].padStart(2, '0');
    }

    function formatDateTime(isoValue) {
        if (!isoValue) return '-';
        var d = new Date(isoValue);
        if (isNaN(d.getTime())) return '-';
        var dd = String(d.getDate()).padStart(2, '0');
        var mm = String(d.getMonth() + 1).padStart(2, '0');
        var yyyy = d.getFullYear();
        var hh = String(d.getHours()).padStart(2, '0');
        var mi = String(d.getMinutes()).padStart(2, '0');
        return dd + '/' + mm + '/' + yyyy + ' ' + hh + ':' + mi;
    }

    function getFieldLabel() {
        var el = document.getElementById('fieldNameTitle');
        return el ? (el.textContent || '').trim() : 'Talhão';
    }

    function generatePhotoId() {
        return 'visit_photo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    }

    function clonePhotos(photos) {
        var safe = Array.isArray(photos) ? photos : [];
        return safe.map(function(photo) {
            return {
                id: photo.id || generatePhotoId(),
                fileName: photo.fileName || 'foto.jpg',
                mimeType: photo.mimeType || 'image/jpeg',
                sizeBytes: Number(photo.sizeBytes || 0),
                dataUrl: photo.dataUrl || '',
                createdAt: photo.createdAt || new Date().toISOString(),
                fieldName: photo.fieldName || getFieldLabel(),
                rawFile: photo.rawFile || null,
                markedForRemoval: photo.markedForRemoval || false
            };
        });
    }

    function normalizeVisitPhotos(visit) {
        if (!visit) return;
        visit.fotos = clonePhotos(visit.fotos || []);
    }

    function clearPhotoInput() {
        if (visitPhotoInput) visitPhotoInput.value = '';
    }

    function readFileAsDataUrl(file) {
        return new Promise(function(resolve, reject) {
            var reader = new FileReader();
            reader.onload = function() { resolve(reader.result); };
            reader.onerror = function() { reject(reader.error || new Error('Falha ao ler arquivo')); };
            reader.readAsDataURL(file);
        });
    }

    function validatePhotoFile(file) {
        if (!file) return 'Arquivo inválido.';
        if (!ALLOWED_PHOTO_TYPES[file.type]) {
            return 'Formato inválido. Use JPG, PNG ou WEBP.';
        }
        if (file.size > MAX_PHOTO_SIZE_BYTES) {
            return 'Arquivo excede 4MB: ' + (file.name || 'foto');
        }
        return '';
    }

    function setPhotoUploadReadonly(readonly) {
        visitPhotoReadonly = !!readonly;
        if (visitPhotoInput) visitPhotoInput.disabled = visitPhotoReadonly;
        if (visitPhotoAddBtn) visitPhotoAddBtn.disabled = visitPhotoReadonly;
        if (visitPhotoUploadArea) {
            visitPhotoUploadArea.classList.toggle('upload-disabled', visitPhotoReadonly);
            visitPhotoUploadArea.setAttribute('aria-disabled', visitPhotoReadonly ? 'true' : 'false');
        }
        renderPhotoPreviewGrid(visitPhotoReadonly);
    }

    function renderPhotoPreviewGrid(readonly) {
        if (!visitPhotoPreview) return;
        var photos = clonePhotos(draftVisitPhotos);

        if (!photos.length) {
            visitPhotoPreview.innerHTML = '<div class="visit-photo-empty">Nenhuma foto adicionada nesta visita.</div>';
            return;
        }

        var html = '';
        photos.forEach(function(photo, idx) {
            var meta = formatDateTime(photo.createdAt) + ' • ' + escapeHtml(photo.fieldName || getFieldLabel());
            var isRemoving = photo.markedForRemoval;
            var cardClass = 'visit-photo-card' + (isRemoving ? ' visit-photo-card--removing' : '');
            html += '<div class="' + cardClass + '" data-photo-index="' + idx + '">';
            if (isRemoving) {
                html += '<img class="visit-photo-image" src="' + escapeAttr(photo.dataUrl) + '" alt="Foto marcada para remoção ' + (idx + 1) + '">';
                html += '<div class="visit-photo-remove-overlay"><i class="fas fa-trash"></i><span>Será removida</span></div>';
                if (!readonly) {
                    html += '<button type="button" class="visit-photo-restore" data-restore-photo="' + idx + '" aria-label="Restaurar foto">';
                    html += '<i class="fas fa-undo"></i></button>';
                }
                html += '<div class="visit-photo-caption">Será removida ao salvar</div>';
            } else {
                html += '<img class="visit-photo-image" src="' + escapeAttr(photo.dataUrl) + '" alt="Foto da visita ' + (idx + 1) + '" data-open-lightbox="' + idx + '">';
                if (!readonly) {
                    html += '<button type="button" class="visit-photo-remove" data-remove-photo="' + idx + '" aria-label="Remover foto">';
                    html += '<i class="fas fa-times"></i></button>';
                }
                html += '<div class="visit-photo-caption">';
                html += '<div class="text-truncate">' + escapeHtml(photo.fileName || ('foto-' + (idx + 1))) + '</div>';
                html += '<div class="text-truncate">' + meta + '</div>';
                html += '</div>';
            }
            html += '</div>';
        });
        visitPhotoPreview.innerHTML = html;

        visitPhotoPreview.querySelectorAll('[data-open-lightbox]').forEach(function(el) {
            el.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                var photoIndex = Number(this.getAttribute('data-open-lightbox'));
                openPhotoLightbox(draftVisitPhotos, photoIndex, 'Evidencias da Visita');
            });
        });

        visitPhotoPreview.querySelectorAll('[data-remove-photo]').forEach(function(el) {
            el.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (visitPhotoReadonly) return;
                var photoIndex = Number(this.getAttribute('data-remove-photo'));
                if (isNaN(photoIndex) || photoIndex < 0 || photoIndex >= draftVisitPhotos.length) return;
                draftVisitPhotos[photoIndex].markedForRemoval = true;
                renderPhotoPreviewGrid(false);
            });
        });

        visitPhotoPreview.querySelectorAll('[data-restore-photo]').forEach(function(el) {
            el.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (visitPhotoReadonly) return;
                var photoIndex = Number(this.getAttribute('data-restore-photo'));
                if (isNaN(photoIndex) || photoIndex < 0 || photoIndex >= draftVisitPhotos.length) return;
                draftVisitPhotos[photoIndex].markedForRemoval = false;
                renderPhotoPreviewGrid(false);
            });
        });
    }

    function openPhotoLightbox(photos, startIndex, title) {
        var list = clonePhotos(photos);
        if (!list.length || !lightboxModalEl || !lightboxImageEl) return;

        lightboxState.photos = list;
        lightboxState.index = Math.max(0, Math.min(startIndex || 0, list.length - 1));
        lightboxState.title = title || 'Evidencia Fotografica';

        updateLightboxContent();
        if (!lightboxModal) lightboxModal = new bootstrap.Modal(lightboxModalEl);
        lightboxModal.show();
    }

    function updateLightboxContent() {
        if (!lightboxState.photos.length) return;
        var photo = lightboxState.photos[lightboxState.index];
        if (!photo || !lightboxImageEl) return;

        lightboxImageEl.src = photo.dataUrl || '';
        lightboxImageEl.alt = photo.fileName || 'Foto da visita';

        if (lightboxTitleEl) {
            lightboxTitleEl.textContent = (lightboxState.title || 'Evidencia Fotografica') +
                ' (' + (lightboxState.index + 1) + '/' + lightboxState.photos.length + ')';
        }
        if (lightboxMetaEl) {
            var sizeKb = photo.sizeBytes ? Math.max(1, Math.round(photo.sizeBytes / 1024)) : 0;
            lightboxMetaEl.textContent =
                (photo.fileName || 'foto') + ' • ' +
                formatDateTime(photo.createdAt) + ' • ' +
                (photo.fieldName || getFieldLabel()) +
                (sizeKb ? ' • ' + sizeKb + 'KB' : '');
        }

        var single = lightboxState.photos.length <= 1;
        if (lightboxPrevBtn) lightboxPrevBtn.disabled = single;
        if (lightboxNextBtn) lightboxNextBtn.disabled = single;
    }

    function handlePhotoFiles(files) {
        if (visitPhotoReadonly) return;
        var incoming = Array.prototype.slice.call(files || []);
        if (!incoming.length) return;

        var activeCount = draftVisitPhotos.filter(function(p) { return !p.markedForRemoval; }).length;
        var slotsLeft = MAX_VISIT_PHOTOS - activeCount;
        if (slotsLeft <= 0) {
            NotificationSystem.warning('Limite maximo de ' + MAX_VISIT_PHOTOS + ' fotos por visita.', 'Limite Atingido');
            clearPhotoInput();
            return;
        }

        var valid = [];
        for (var i = 0; i < incoming.length; i++) {
            var err = validatePhotoFile(incoming[i]);
            if (err) {
                NotificationSystem.error(err, 'Arquivo Inválido');
                continue;
            }
            valid.push(incoming[i]);
        }

        if (!valid.length) {
            clearPhotoInput();
            return;
        }

        if (valid.length > slotsLeft) {
            valid = valid.slice(0, slotsLeft);
            NotificationSystem.warning('Apenas ' + slotsLeft + ' foto(s) foram adicionadas por limite de capacidade.', 'Limite de Fotos');
        }

        var readPromises = valid.map(function(file) {
            return readFileAsDataUrl(file).then(function(dataUrl) {
                return {
                    id: generatePhotoId(),
                    fileName: file.name || 'foto.jpg',
                    mimeType: file.type || 'image/jpeg',
                    sizeBytes: Number(file.size || 0),
                    dataUrl: dataUrl,
                    createdAt: new Date().toISOString(),
                    fieldName: getFieldLabel(),
                    rawFile: file   // Preserva File para upload MinIO
                };
            });
        });

        Promise.all(readPromises)
            .then(function(newPhotos) {
                draftVisitPhotos = draftVisitPhotos.concat(newPhotos);
                renderPhotoPreviewGrid(false);
                NotificationSystem.success(newPhotos.length + ' foto(s) adicionada(s) com sucesso.', 'Evidencias Atualizadas');
            })
            .catch(function(err) {
                console.error('Erro ao processar fotos da visita:', err);
                NotificationSystem.error('Não foi possível processar as fotos selecionadas.', 'Falha no Upload');
            })
            .finally(function() {
                clearPhotoInput();
            });
    }

    if (visitPhotoUploadArea) {
        visitPhotoUploadArea.addEventListener('click', function(e) {
            if (visitPhotoReadonly) return;
            if (e.target && e.target.closest('#visitPhotoAddBtn')) return;
            if (visitPhotoInput) visitPhotoInput.click();
        });
    }

    if (visitPhotoAddBtn) {
        visitPhotoAddBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (visitPhotoReadonly) return;
            if (visitPhotoInput) visitPhotoInput.click();
        });
    }

    if (visitPhotoInput) {
        visitPhotoInput.addEventListener('change', function(e) {
            handlePhotoFiles((e.target && e.target.files) || []);
        });
    }

    if (lightboxPrevBtn) {
        lightboxPrevBtn.addEventListener('click', function() {
            if (lightboxState.photos.length <= 1) return;
            lightboxState.index = (lightboxState.index - 1 + lightboxState.photos.length) % lightboxState.photos.length;
            updateLightboxContent();
        });
    }

    if (lightboxNextBtn) {
        lightboxNextBtn.addEventListener('click', function() {
            if (lightboxState.photos.length <= 1) return;
            lightboxState.index = (lightboxState.index + 1) % lightboxState.photos.length;
            updateLightboxContent();
        });
    }

    window.openVisitPhotoLightbox = function(visitIndex, photoIndex) {
        var visit = state.visitsData[visitIndex];
        if (!visit) return;
        normalizeVisitPhotos(visit);
        openPhotoLightbox(visit.fotos, photoIndex || 0, normalizeVisitTitle(visit.title || 'Visita Técnica'));
    };

    function filterDiagnostics(query) {
        var q = query.toLowerCase().trim();
        if (!q) return diagnosticDatabase.filter(function(item) { return !isSelected(item.id); });
        return diagnosticDatabase.filter(function(item) {
            return item.nome.toLowerCase().indexOf(q) !== -1 && !isSelected(item.id);
        });
    }

    function isSelected(id) {
        return selectedDiagnostics.some(function(s) { return s.id === id; });
    }

    function renderDropdown(query) {
        var results = filterDiagnostics(query);
        var html = '';
        var grouped = {};
        results.forEach(function(item) {
            if (!grouped[item.tipo]) grouped[item.tipo] = [];
            grouped[item.tipo].push(item);
        });

        var order = ['praga', 'doenca', 'deficiencia'];
        order.forEach(function(tipo) {
            if (grouped[tipo] && grouped[tipo].length > 0) {
                html += '<div class="diagnostic-dropdown-category">' + categoryLabels[tipo] + '</div>';
                grouped[tipo].forEach(function(item) {
                    html += '<div class="diagnostic-dropdown-item" data-id="' + item.id + '">';
                    html += '<span class="item-name">' + item.nome + '</span>';
                    html += '<span class="item-add-btn">+ Adicionar</span>';
                    html += '</div>';
                });
                delete grouped[tipo];
            }
        });

        Object.keys(grouped).forEach(function(tipo) {
            if (grouped[tipo].length > 0) {
                html += '<div class="diagnostic-dropdown-category">Outros</div>';
                grouped[tipo].forEach(function(item) {
                    html += '<div class="diagnostic-dropdown-item" data-id="' + item.id + '">';
                    html += '<span class="item-name">' + item.nome + '</span>';
                    html += '<span class="item-add-btn">+ Adicionar</span>';
                    html += '</div>';
                });
            }
        });

        if (!html) {
            html = '<div class="diagnostic-dropdown-item" style="color: var(--color-text-muted); cursor: default; padding: 1rem; text-align: center;">Item não encontrado.<br><small class="text-primary">Cadastre na Biblioteca Agrícola</small></div>';
        }

        dropdown.innerHTML = html;
        dropdown.classList.add('show');

        dropdown.querySelectorAll('.diagnostic-dropdown-item[data-id]').forEach(function(el) {
            el.addEventListener('click', function() {
                var id = Number(this.getAttribute('data-id'));
                var item = diagnosticDatabase.find(function(d) { return d.id === id; });
                if (item) addDiagnostic(item, 'LEVE');

            });
        });
    }

    function addDiagnostic(item, level) {
        if (isSelected(item.id)) return;
        selectedDiagnostics.push({ id: item.id, nome: item.nome, tipo: item.tipo, nivel: level || 'LEVE' });
        renderChips();

        searchInput.value = '';
        dropdown.classList.remove('show');
        searchInput.focus();
    }

    function removeDiagnostic(id) {
        var numId = Number(id);
        selectedDiagnostics = selectedDiagnostics.filter(function(s) { return s.id !== numId; });
        renderChips();
    }

    function updateDiagnosticLevel(id, level) {
        selectedDiagnostics.forEach(function(s) { 
            if (s.id == id) s.nivel = level; 
        });
        renderChips();
    }

    function getSeverityClass(level) {
        if (level === 'SEVERO') return 'severity-severo';
        if (level === 'MODERADO') return 'severity-moderado';
        return 'severity-leve';
    }


    function renderChips() {
        if (selectedDiagnostics.length === 0) {
            chipsContainer.innerHTML = '<div class="diagnostic-empty">Nenhum diagnóstico selecionado</div>';
            return;
        }
        var html = '';
        selectedDiagnostics.forEach(function(s) {
            html += '<div class="diagnostic-chip ' + getSeverityClass(s.nivel) + '" data-id="' + s.id + '">';
            html += '<span class="chip-name">' + s.nome + '</span>';
            html += '<select class="chip-level" data-id="' + s.id + '">';
            html += '<option' + (s.nivel === 'LEVE' ? ' selected' : '') + ' value="LEVE">Leve</option>';
            html += '<option' + (s.nivel === 'MODERADO' ? ' selected' : '') + ' value="MODERADO">Moderado</option>';
            html += '<option' + (s.nivel === 'SEVERO' ? ' selected' : '') + ' value="SEVERO">Severo</option>';
            html += '</select>';
            html += '<span class="chip-remove" data-id="' + s.id + '"><i class="fas fa-times"></i></span>';
            html += '</div>';
        });

        chipsContainer.innerHTML = html;

        chipsContainer.querySelectorAll('.chip-level').forEach(function(sel) {
            sel.addEventListener('change', function() {
                updateDiagnosticLevel(this.getAttribute('data-id'), this.value);
            });
        });
        chipsContainer.querySelectorAll('.chip-remove').forEach(function(btn) {
            btn.addEventListener('click', function() {
                removeDiagnostic(this.getAttribute('data-id'));
            });
        });
    }

    function clearDiagnostics() {
        selectedDiagnostics = [];
        renderChips();
        searchInput.value = '';
        dropdown.classList.remove('show');
    }

    function setDiagnosticsFromData(items) {
        selectedDiagnostics = [];
        if (items && items.length) {
            items.forEach(function(item) {
                selectedDiagnostics.push({ id: item.id, nome: item.nome, tipo: item.tipo, nivel: item.nivel || 'LEVE' });
            });
        }
        renderChips();
    }


    // Eventos do input de busca
    searchInput.addEventListener('input', function() {
        if (this.value.length > 0) { renderDropdown(this.value); }
        else { dropdown.classList.remove('show'); }
    });

    searchInput.addEventListener('focus', function() {
        if (this.value.length > 0) renderDropdown(this.value);
    });

    document.addEventListener('click', function(e) {
        if (!e.target.closest('.diagnostic-search-wrapper')) dropdown.classList.remove('show');
    });

    // ===== ABRIR DETALHES DE VISITA =====

    function openVisitDetail(index) {
        var v = state.visitsData[index];
        if (!v) return;
        normalizeVisitPhotos(v);
        var isFinalized = v.status === 'FINALIZED';
        state.visitEditMode = true;
        state.editingVisitId = v.id;
        state.editingVisitIndex = index;

        document.getElementById('visitModalTitle').textContent = isFinalized
            ? 'Ver Visita — ' + normalizeVisitTitle(v.title || '') + ' (Somente Leitura)'
            : 'Editar Visita Técnica - ' + normalizeVisitTitle(v.title || '');
        document.getElementById('visitModalSubmitText').textContent = 'Salvar Alterações';
        document.getElementById('visitTitle').value = v.title || '';
        document.getElementById('visitDate').value = v.date || '';
        document.getElementById('visitTimeStart').value = formatTimeOnly(v.horaInicio);
        document.getElementById('visitDateEnd').value = v.dataFim || '';
        document.getElementById('visitTimeEnd').value = formatTimeOnly(v.horaFim);
        document.getElementById('visitDiagnostico').value = v.diagnostico || '';
        document.getElementById('visitActivities').value = v.atividades || '';
        document.getElementById('visitNextSteps').value = v.proximasEtapas || '';
        setDiagnosticsFromData(v.diagnosticos || []);
        draftVisitPhotos = clonePhotos(v.fotos || []);
        renderPhotoPreviewGrid(false);
        setPhotoUploadReadonly(isFinalized);
        clearPhotoInput();

        var deleteBtn = document.getElementById('visitDeleteBtn');
        if (deleteBtn) {
            if (isFinalized) {
                deleteBtn.classList.add('d-none');
            } else {
                deleteBtn.classList.remove('d-none');
            }
        }

        var submitBtn = document.getElementById('visitModalSubmitText');
        if (submitBtn) submitBtn.parentElement.style.display = isFinalized ? 'none' : 'inline-block';

        if (isFinalized) {
            document.getElementById('newVisitModal').querySelectorAll('input, select, textarea').forEach(function(el) {
                el.disabled = true;
                if (el.tagName === 'TEXTAREA') el.style.resize = 'none';
            });
            if (searchInput) searchInput.disabled = true;
            chipsContainer.querySelectorAll('.chip-remove').forEach(function(el) {
                el.style.display = 'none';
            });
            chipsContainer.querySelectorAll('.chip-level').forEach(function(sel) {
                sel.disabled = true;
            });
        } else {
            document.getElementById('newVisitModal').querySelectorAll('input, select, textarea').forEach(function(el) {
                if (el.id !== 'visitTimeStart' && el.id !== 'visitDateEnd' && el.id !== 'visitTimeEnd') {
                    el.disabled = false;
                    if (el.tagName === 'TEXTAREA') el.style.resize = 'vertical';
                }
            });
        }

        new bootstrap.Modal(document.getElementById('newVisitModal')).show();
    }
    window.openVisitDetail = openVisitDetail;

    // ===== RENDERIZAÇÃO DE VISITAS =====

    var filteredVisits = [];
    var visitsCurrentPage = 1;
    var visitsPerPage = 5;
    var visitFilterText = '';
    var visitDateStart = '';
    var visitDateEnd = '';
    var visitSeverity = 'all';
    var lastEmptyVisitQuery = null;
    var visitEmptyNotifyTimer = null;
    var visitAllowEmptyNotification = false;

    function normalizeVisitTitle(rawTitle) {
        var title = (rawTitle || '').trim().replace(/\s+/g, ' ');
        if (!title) return 'Visita Técnica';
        return title.charAt(0).toUpperCase() + title.slice(1);
    }

    var visitSearchEl = document.getElementById('visitSearchInput');
    if (visitSearchEl) {
        visitSearchEl.addEventListener('input', function(e) {
            visitFilterText = (e.target.value || '').trim().toLowerCase();
            visitsCurrentPage = 1;
            visitAllowEmptyNotification = false;
            renderVisits();
            scheduleVisitEmptyNotification();
        });

        visitSearchEl.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                triggerVisitEmptyNotification();
            }
        });
    }

    var visitDateStartEl = document.getElementById('visitDateStartFilter');
    if (visitDateStartEl) {
        visitDateStartEl.addEventListener('change', function(e) {
            visitDateStart = (e.target.value || '').trim();
            visitsCurrentPage = 1;
            clearVisitEmptyNotificationTimer();
            visitAllowEmptyNotification = true;
            renderVisits();
        });
    }

    var visitDateEndEl = document.getElementById('visitDateEndFilter');
    if (visitDateEndEl) {
        visitDateEndEl.addEventListener('change', function(e) {
            visitDateEnd = (e.target.value || '').trim();
            visitsCurrentPage = 1;
            clearVisitEmptyNotificationTimer();
            visitAllowEmptyNotification = true;
            renderVisits();
        });
    }

    var visitSeverityEl = document.getElementById('visitSeverityFilter');
    if (visitSeverityEl) {
        visitSeverityEl.addEventListener('change', function(e) {
            visitSeverity = (e.target.value || 'all').toLowerCase();
            visitsCurrentPage = 1;
            clearVisitEmptyNotificationTimer();
            visitAllowEmptyNotification = true;
            renderVisits();
        });
    }

    var visitClearBtn = document.getElementById('visitClearFiltersBtn');
    if (visitClearBtn) {
        visitClearBtn.addEventListener('click', function() {
            visitFilterText = '';
            visitDateStart = '';
            visitDateEnd = '';
            visitSeverity = 'all';
            visitsCurrentPage = 1;
            visitAllowEmptyNotification = false;
            clearVisitEmptyNotificationTimer();

            if (visitSearchEl) visitSearchEl.value = '';
            if (visitDateStartEl) visitDateStartEl.value = '';
            if (visitDateEndEl) visitDateEndEl.value = '';
            if (visitSeverityEl) visitSeverityEl.value = 'all';

            renderVisits();
        });
    }

    function clearVisitEmptyNotificationTimer() {
        if (visitEmptyNotifyTimer) {
            clearTimeout(visitEmptyNotifyTimer);
            visitEmptyNotifyTimer = null;
        }
    }

    function scheduleVisitEmptyNotification() {
        clearVisitEmptyNotificationTimer();
        if (!visitFilterText) return;
        visitEmptyNotifyTimer = setTimeout(function() {
            visitAllowEmptyNotification = true;
            renderVisits();
        }, 500);
    }

    function triggerVisitEmptyNotification() {
        clearVisitEmptyNotificationTimer();
        visitAllowEmptyNotification = true;
        renderVisits();
    }

    function normalizeSeverityValue(value) {
        return (value || '').toUpperCase().trim();
    }

    function getVisitSeverityLabel(value) {
        if (value === 'SEVERO') return 'Severo';
        if (value === 'MODERADO') return 'Moderado';
        if (value === 'LEVE') return 'Leve';
        return value || 'Severidade';
    }


    function renderVisitActiveFilters() {
        var container = document.getElementById('visitActiveFilters');
        if (!container) return;

        var chips = [];
        if (visitFilterText) chips.push('Busca: "' + escapeHtml(visitFilterText) + '"');
        if (visitDateStart) chips.push('De: ' + escapeHtml(FD.formatDate(visitDateStart)));
        if (visitDateEnd) chips.push('Até: ' + escapeHtml(FD.formatDate(visitDateEnd)));
        if (visitSeverity !== 'all') chips.push('Severidade: ' + escapeHtml(getVisitSeverityLabel(visitSeverity)));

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

    function renderVisits(resetPage) {
        if (resetPage) visitsCurrentPage = 1;

        var timeline = document.getElementById('visitsTimeline');
        state.visitsData.forEach(function(visit) { normalizeVisitPhotos(visit); });
        filteredVisits = state.visitsData.filter(function(v) {
            if (v.cycleId !== state.viewFilter) return false;
            var visitDate = (v.date || '').slice(0, 10);

            if (visitDateStart && (!visitDate || visitDate < visitDateStart)) return false;
            if (visitDateEnd && (!visitDate || visitDate > visitDateEnd)) return false;

            if (visitFilterText) {
                var searchStr = ((v.title || '') + ' ' + (v.atividades || '') + ' ' + (v.proximasEtapas || '') + ' ' + FD.formatDate(v.date || '')).toLowerCase();
                if (searchStr.indexOf(visitFilterText) === -1) return false;
            }

            if (visitSeverity !== 'all') {
                var diagnostics = v.diagnosticos || [];
                var hasMatch = diagnostics.some(function(diag) {
                    return normalizeSeverityValue(diag.nivel) === visitSeverity;
                });
                if (!hasMatch) return false;
            }
            return true;
        });

        renderVisitActiveFilters();

        var totalPages = Math.max(1, Math.ceil(filteredVisits.length / visitsPerPage));
        if (visitsCurrentPage > totalPages) {
            visitsCurrentPage = totalPages;
        }

        if (filteredVisits.length === 0) {
            var hasActiveFilters = !!visitFilterText || !!visitDateStart || !!visitDateEnd || visitSeverity !== 'all';
            if (hasActiveFilters) {
                var currentKey = [visitFilterText || '__no_text__', visitDateStart || '__no_start__', visitDateEnd || '__no_end__', visitSeverity].join('|');
                if (visitAllowEmptyNotification && lastEmptyVisitQuery !== currentKey) {
                    lastEmptyVisitQuery = currentKey;
                    NotificationSystem.info('Nenhum resultado encontrado com os filtros aplicados.', 'Busca Vazia');
                    visitAllowEmptyNotification = false;
                }
                timeline.innerHTML = '<div class="text-center text-muted py-5"><i class="fas fa-search fa-2x mb-3 opacity-25"></i><p>Nenhuma visita encontrada com os filtros selecionados.</p></div>';
            } else {
                timeline.innerHTML = '<div class="text-center text-muted py-5"><i class="fas fa-history fa-2x mb-3 opacity-25"></i><p>Nenhuma visita registrada neste ciclo.</p></div>';
            }
            updateVisitsPagination();
            return;
        }
        lastEmptyVisitQuery = null;
        visitAllowEmptyNotification = false;

        var start = (visitsCurrentPage - 1) * visitsPerPage;
        var end = start + visitsPerPage;
        var pageData = filteredVisits.slice(start, end);

        var html = '';
        pageData.forEach(function(v) {
            var originalIndex = state.visitsData.indexOf(v);

            html += '<div class="timeline-item clickable" onclick="openVisitDetail(' + originalIndex + ')">';
            html += '<div class="timeline-dot visit"></div>';
            html += '<div class="timeline-header">';
            html += '<div>';
            html += '<div class="timeline-title">' + escapeHtml(normalizeVisitTitle(v.title || '')) + '</div>';
            var timeRange = escapeHtml(formatTimeOnly(v.horaInicio) || '--:--') + ' — ';
            if (v.dataFim && v.dataFim !== v.date) {
                timeRange += escapeHtml(FD.formatDate(v.dataFim)) + ' ' + escapeHtml(formatTimeOnly(v.horaFim) || '--:--');
            } else {
                timeRange += escapeHtml(formatTimeOnly(v.horaFim) || '--:--');
            }
            html += '<div class="timeline-date"><i class="fas fa-calendar-alt me-1"></i>' + escapeHtml(FD.formatDate(v.date || '')) + ' • ' + timeRange + '</div>';
            html += '</div>';
            html += '<div class="d-flex align-items-center gap-2">';
            if (v.status === 'OPEN') {
                html += '<button class="btn btn-sm btn-outline-success rounded-pill" data-finalize-visit="' + v.id + '" title="Finalizar Visita">';
                html += '<i class="fas fa-check me-1"></i>Finalizar</button>';
            } else if (v.status === 'FINALIZED') {
                html += '<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2 py-1" style="font-size: 0.72rem;"><i class="fas fa-check-circle me-1"></i>Finalizada</span>';
            }
            html += '<span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-3 py-1" style="font-size: 0.75rem;">Visita Técnica</span>';
            html += '</div>';
            html += '</div>';
            html += '<div class="timeline-body">';
            html += '<p class="mb-2">' + escapeHtml(v.atividades || '-') + '</p>';
            html += '<p class="mb-0"><strong>Próximas etapas:</strong> ' + escapeHtml(v.proximasEtapas || '-') + '</p>';
            html += '</div>';

            if (v.fotos && v.fotos.length) {
                html += '<div class="timeline-photo-strip">';
                var previewLimit = Math.min(3, v.fotos.length);
                for (var p = 0; p < previewLimit; p++) {
                    html += '<img class="timeline-photo-thumb" src="' + escapeAttr(v.fotos[p].dataUrl) + '" alt="Foto visita" data-visit-index="' + originalIndex + '" data-photo-index="' + p + '">';
                }
                if (v.fotos.length > previewLimit) {
                    html += '<span class="timeline-photo-counter">+' + (v.fotos.length - previewLimit) + '</span>';
                }
                html += '<span class="timeline-photo-counter">' + v.fotos.length + ' foto(s)</span>';
                html += '</div>';
            }

            html += '<div class="timeline-tags">';
            (v.diagnosticos || []).forEach(function(d) {
                html += '<span class="badge ' + getSeverityClass(d.nivel) + ' rounded-pill px-2 py-1" style="font-size: 0.72rem;">' + escapeHtml(d.nome) + ' — ' + escapeHtml(d.nivel) + '</span>';
            });
            html += '</div></div>';
        });
        timeline.innerHTML = html;

        var items = timeline.querySelectorAll('.timeline-item');
        for (var i = 0; i < items.length; i++) {
            items[i].classList.add('animate-table-row');
            items[i].style.animationDelay = (i * 0.02) + 's';
        }

        timeline.querySelectorAll('.timeline-photo-thumb').forEach(function(thumb) {
            thumb.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                var visitIndex = Number(this.getAttribute('data-visit-index'));
                var photoIndex = Number(this.getAttribute('data-photo-index'));
                window.openVisitPhotoLightbox(visitIndex, photoIndex);
            });
        });

        // Finalizar visita — listener direto (mesmo padrão das fotos)
        timeline.querySelectorAll('[data-finalize-visit]').forEach(function(btn) {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                var visitId = this.getAttribute('data-finalize-visit');
                if (!visitId) return;

                NotificationSystem.confirm({
                    title: 'Finalizar Visita',
                    message: 'Deseja encerrar esta visita? A hora de término será registrada automaticamente.',
                    confirmText: 'Finalizar',
                    confirmClass: 'btn-success',
                    onConfirm: function() {
                        VisitService.finalize(Number(visitId))
                            .then(function(updated) {
                                for (var i = 0; i < state.visitsData.length; i++) {
                                    if (state.visitsData[i].id == visitId) {
                                        state.visitsData[i] = updated;
                                        break;
                                    }
                                }
                                NotificationSystem.success('Visita finalizada com sucesso!', 'Visita Encerrada');
                                renderVisits(true);
                            })
                            .catch(function(err) {
                                var msg = (err && err.message) || 'Não foi possível finalizar a visita.';
                                NotificationSystem.error(msg, 'Erro ao Finalizar');
                            });
                    }
                });
            });
        });

        updateVisitsPagination();
    }

    function updateVisitsPagination() {
        var container = document.getElementById('visitsPaginationContainer');
        var info = document.getElementById('visitsPaginationInfo');
        var list = document.getElementById('visitsPaginationList');

        if (!container || filteredVisits.length === 0) {
            if (container) container.style.setProperty('display', 'none', 'important');
            return;
        }

        container.style.display = 'flex';
        container.style.removeProperty('display');

        var totalItems = filteredVisits.length;
        var totalPages = Math.ceil(totalItems / visitsPerPage);

        var startItem = ((visitsCurrentPage - 1) * visitsPerPage) + 1;
        var endItem = Math.min((visitsCurrentPage - 1) * visitsPerPage + visitsPerPage, totalItems);
        info.innerHTML = 'Exibindo <strong>' + startItem + '-' + endItem + '</strong> de <strong>' + totalItems + '</strong> visitas';

        var html = '';

        var prevDisabled = visitsCurrentPage <= 1 ? 'disabled' : '';
        html += '<li class="page-item ' + prevDisabled + '"><a class="page-link border-0 bg-transparent" href="#" onclick="changeVisitPage(' + (visitsCurrentPage - 1) + '); return false;">Anterior</a></li>';

        var startPage = Math.max(1, visitsCurrentPage - 2);
        var endPage = Math.min(totalPages, startPage + 4);

        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (var i = startPage; i <= endPage; i++) {
            var activeClass = i === visitsCurrentPage ? 'active' : '';
            var activeStyle = i === visitsCurrentPage ? 'style="background-color: var(--color-primary); border-color: var(--color-primary);"' : '';
            html += '<li class="page-item ' + activeClass + '"><a class="page-link border-0 rounded-2" href="#" ' + activeStyle + ' onclick="changeVisitPage(' + i + '); return false;">' + i + '</a></li>';
        }

        var nextDisabled = visitsCurrentPage >= totalPages ? 'disabled' : '';
        html += '<li class="page-item ' + nextDisabled + '"><a class="page-link border-0 bg-transparent" href="#" onclick="changeVisitPage(' + (visitsCurrentPage + 1) + '); return false;">Próximo</a></li>';

        list.innerHTML = html;
    }

    function changeVisitPage(page) {
        var totalPages = Math.ceil(filteredVisits.length / visitsPerPage);
        if (page < 1 || page > totalPages) return;

        visitsCurrentPage = page;
        renderVisits();
    }
    window.changeVisitPage = changeVisitPage;

    // ===== HANDLER: SALVAR VISITA =====

    var saveVisitBtn = document.getElementById('visitModalSubmitBtn');
    if (saveVisitBtn) {
        saveVisitBtn.addEventListener('click', function() {
            var currentVisit = state.editingVisitIndex !== null ? state.visitsData[state.editingVisitIndex] : null;
            if (currentVisit && currentVisit.status === 'FINALIZED') {
                NotificationSystem.warning('Esta visita já foi finalizada e não pode ser editada.', 'Somente Leitura');
                return;
            }

            var rawTitle = document.getElementById('visitTitle').value.trim();
            var date = document.getElementById('visitDate').value;

            var missingFields = [];
            if (!rawTitle) missingFields.push('Título');
            if (!date) missingFields.push('Data');
            if (missingFields.length > 0) {
                NotificationSystem.warning('Preencha os campos obrigatórios: ' + missingFields.join(', ') + '.', 'Campos Obrigatórios');
                return;
            }

            var title = normalizeVisitTitle(rawTitle);

            var data = {
                title: title,
                date: date,
                diagnostico: document.getElementById('visitDiagnostico').value.trim(),
                atividades: document.getElementById('visitActivities').value.trim(),
                diagnosticos: selectedDiagnostics.slice(),
                proximasEtapas: document.getElementById('visitNextSteps').value.trim(),
                fotos: draftVisitPhotos.slice()
            };

            var savePromise;
            if (state.visitEditMode && state.editingVisitId) {
                savePromise = VisitService.update(state.editingVisitId, data);
            } else {
                savePromise = VisitService.create(state.fieldId, data);
            }

            savePromise
                .then(function(result) {
                    // Upload das fotos novas (apenas arquivos locais com rawFile)
                    var photosToUpload = [];
                    for (var i = 0; i < draftVisitPhotos.length; i++) {
                        if (draftVisitPhotos[i].rawFile && !draftVisitPhotos[i].markedForRemoval) {
                            photosToUpload.push(draftVisitPhotos[i].rawFile);
                        }
                    }

                    if (photosToUpload.length > 0 && result && result.id) {
                        var uploadChain = Promise.resolve(result);
                        photosToUpload.forEach(function(file) {
                            uploadChain = uploadChain.then(function(latestVisit) {
                                return VisitService.uploadPhoto(latestVisit.id, file);
                            });
                        });
                        return uploadChain;
                    }
                    return result;
                })
                .then(function(result) {
                    var modal = bootstrap.Modal.getInstance(document.getElementById('newVisitModal'));
                    if (modal) modal.hide();
                    if (state.visitEditMode && state.editingVisitIndex !== null) {
                        state.visitsData[state.editingVisitIndex] = result;
                        NotificationSystem.success('Visita atualizada com sucesso!', 'Visita Atualizada');
                    } else {
                        state.visitsData.unshift(result);
                        NotificationSystem.success('Visita registrada com sucesso!', 'Visita Registrada');
                    }
                    renderVisits();
                })
                .catch(function(err) {
                    console.error('Erro ao salvar visita:', err);
                    var msg = (err && err.message) || 'Não foi possível salvar a visita.';
                    NotificationSystem.error(msg, 'Erro ao Salvar');
                });
        });
    }

    var deleteVisitBtn = document.getElementById('visitDeleteBtn');
    if (deleteVisitBtn) {
        deleteVisitBtn.addEventListener('click', function() {
            if (!state.visitEditMode || !state.editingVisitId) return;

            NotificationSystem.confirm({
                title: 'Excluir Visita',
                message: 'Esta visita será removida permanentemente do ciclo atual.',
                confirmText: 'Excluir',
                confirmClass: 'btn-danger',
                onConfirm: function() {
                    VisitService.delete(state.editingVisitId)
                        .then(function() {
                            var modal = bootstrap.Modal.getInstance(document.getElementById('newVisitModal'));
                            if (modal) modal.hide();

                            state.visitsData = state.visitsData.filter(function(v) {
                                return v.id !== state.editingVisitId;
                            });

                            NotificationSystem.success('Visita excluída com sucesso!', 'Visita Removida');
                            renderVisits(true);

                            var currentCycleCount = state.visitsData.filter(function(v) {
                                return v.cycleId === state.viewFilter;
                            }).length;
                            if (currentCycleCount === 0) {
                                NotificationSystem.info('Não há visitas no ciclo atual.', 'Ciclo Sem Visitas');
                            }
                        })
                        .catch(function(err) {
                            console.error('Erro ao excluir visita:', err);
                            NotificationSystem.error('Não foi possível excluir a visita.', 'Erro ao Excluir');
                        });
                }
            });
        });
    }

    // ===== REGISTRO NO NAMESPACE =====

    FD.renderVisits = renderVisits;

})();

