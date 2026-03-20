# Cycle & Visit Backend Integration — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Connect the frontend modules Cycle and Visit to the Spring Boot backend, aligning all request/response DTOs so the app works end-to-end with the real API.

**Architecture:** Frontend services (CycleService, VisitService) get internal `mapToBackend`/`mapFromBackend` functions. Backend enriches DiagnosticoItemResponse with `nome`/`tipo`. ApiClient gains `upload()` for multipart. The new cycle modal becomes a confirmation dialog. A "Finalize Visit" button replaces the manual horaFim field.

**Tech Stack:** Vanilla JS (IIFE, var, ES5), Spring Boot 3.4.3, Java 21, MapStruct, MinIO, PostgreSQL

**Design doc:** `docs/plans/2026-03-20-cycle-visit-integration-design.md`

---

## Task 1: Backend — Enrich DiagnosticoItemResponse

**Files:**
- Modify: `/home/carlos-garcia/safra-logic-backend/src/main/java/com/safralogic/backend/modules/visit/api/dto/response/DiagnosticoItemResponse.java`
- Modify: `/home/carlos-garcia/safra-logic-backend/src/main/java/com/safralogic/backend/modules/visit/api/mapper/VisitApiMapper.java`

**Step 1: Update DiagnosticoItemResponse record**

Add `nome` and `tipo` fields:

```java
package com.safralogic.backend.modules.visit.api.dto.response;

import com.safralogic.backend.modules.visit.domain.enums.SeverityLevel;
import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Item de diagnóstico com dados desnormalizados do catálogo")
public record DiagnosticoItemResponse(
        @Schema(description = "ID do item no catálogo AgriLibrary", example = "42") Long agrilibraryId,
        @Schema(description = "Nível de incidência", example = "SEVERO") SeverityLevel nivel,
        @Schema(description = "Nome do diagnóstico", example = "Lagarta-do-Cartucho") String nome,
        @Schema(description = "Tipo do diagnóstico", example = "PEST") String tipo
) {}
```

**Step 2: Update VisitApiMapper to resolve nome/tipo**

Inject the AgriLibrary repository or facade and override `toItemResponse`:

```java
package com.safralogic.backend.modules.visit.api.mapper;

import java.util.Collections;
import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;
import org.springframework.beans.factory.annotation.Autowired;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.safralogic.backend.modules.agrilibrary.domain.entity.AgriculturalLibrary;
import com.safralogic.backend.modules.agrilibrary.domain.port.AgriculturalLibraryPort;
import com.safralogic.backend.modules.visit.api.dto.response.DiagnosticoItemResponse;
import com.safralogic.backend.modules.visit.api.dto.response.VisitResponse;
import com.safralogic.backend.modules.visit.domain.entity.Visit;
import com.safralogic.backend.modules.visit.domain.entity.VisitDiagnosticItem;

@Mapper(componentModel = "spring")
public abstract class VisitApiMapper {

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected AgriculturalLibraryPort agriLibraryPort;

    @Mapping(target = "diagnosticos", source = "items")
    @Mapping(target = "fotos", source = "fotos", qualifiedByName = "jsonToFotoList")
    public abstract VisitResponse toResponse(Visit visit);

    public DiagnosticoItemResponse toItemResponse(VisitDiagnosticItem item) {
        if (item == null) return null;
        String nome = null;
        String tipo = null;
        try {
            AgriculturalLibrary lib = agriLibraryPort.findById(item.getAgrilibraryId());
            if (lib != null) {
                nome = lib.getName();
                tipo = lib.getType() != null ? lib.getType().name() : null;
            }
        } catch (Exception e) {
            // Item not found in catalog — return without enrichment
        }
        return new DiagnosticoItemResponse(
                item.getAgrilibraryId(),
                item.getNivel(),
                nome,
                tipo
        );
    }

    @Named("jsonToFotoList")
    protected List<String> jsonToFotoList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }
}
```

> **Note:** Check the exact port/repository interface name. The backend uses hexagonal architecture. Look for a `findById(Long id)` method on the AgriLibrary port or a `findByIdWithoutUser` variant — the lookup is system-level, not user-scoped. If only user-scoped methods exist, a new port method `findByIdUnenforced(Long)` will be needed.

**Step 3: Verify it compiles**

Run: `cd /home/carlos-garcia/safra-logic-backend && ./mvnw compile -q`
Expected: BUILD SUCCESS

**Step 4: Commit**

```bash
cd /home/carlos-garcia/safra-logic-backend
git add -A
git commit -m "feat(visit): enrich DiagnosticoItemResponse with nome and tipo from AgriLibrary"
```

---

## Task 2: Frontend — Add upload() to ApiClient

**Files:**
- Modify: `/home/carlos-garcia/safralogic-frontend-main/js/services/api-client.js`

**Step 1: Add `upload` method to the public API**

After the `del` method (line ~305), add:

```javascript
        /**
         * Faz upload multipart/form-data (usado para fotos).
         * NÃO define Content-Type manualmente — o browser gera o boundary.
         * @param {string} endpoint - Ex: '/visits/1/photos'
         * @param {FormData} formData
         * @returns {Promise}
         */
        upload: function(endpoint, formData) {
            if (config.USE_MOCK) {
                return Promise.resolve(null);
            }
            var headers = { 'Accept': 'application/json' };
            if (!isPublicEndpoint(endpoint) && typeof TokenService !== 'undefined') {
                var token = TokenService.getToken();
                if (token) {
                    headers['Authorization'] = 'Bearer ' + token;
                }
            }
            return fetch(config.BASE_URL + endpoint, {
                method: 'POST',
                headers: headers,
                body: formData
            }).then(function(response) {
                if (!response.ok) {
                    return response.text().then(function(text) {
                        var errorData;
                        try { errorData = text ? JSON.parse(text) : {}; } catch (e) { errorData = { message: text }; }
                        var errorMsg = (errorData.messages && errorData.messages.length)
                            ? errorData.messages.join(' ')
                            : (errorData.error || errorData.message || ('Erro ' + response.status));
                        var error = new Error(errorMsg);
                        error.status = response.status;
                        error.details = errorData;
                        throw error;
                    });
                }
                if (response.status === 204) return null;
                return response.json();
            });
        },
```

**Step 2: Commit**

```bash
git add js/services/api-client.js
git commit -m "feat(api-client): add upload() method for multipart/form-data requests"
```

---

## Task 3: Frontend — Update CycleService

**Files:**
- Modify: `/home/carlos-garcia/safralogic-frontend-main/js/services/modules/cycle-service.js`

**Step 1: Rewrite cycle-service.js**

Remove dead code (`getAll`, `getById`, `delete`). Simplify `startCycle` to send empty body. Ensure status comparison is uppercase.

```javascript
/**
 * SafraLogic — CycleService
 * Serviço de domínio para gerenciamento de Ciclos de Cultura.
 * Conectado ao backend: /fields/{fieldId}/cycles, /cycles/{id}/finalize
 */
var CycleService = (function() {
    'use strict';

    return {
        /** Lista ciclos de um talhão */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/cycles');
        },

        /** Retorna o ciclo ativo de um talhão (status === 'ACTIVE') */
        getActiveCycle: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                var list = Array.isArray(cycles) ? cycles : [];
                for (var i = 0; i < list.length; i++) {
                    if (list[i].status === 'ACTIVE') return list[i];
                }
                return null;
            });
        },

        /** Retorna ciclos encerrados de um talhão */
        getHistory: function(fieldId) {
            return this.getByField(fieldId).then(function(cycles) {
                var list = Array.isArray(cycles) ? cycles : [];
                var completed = [];
                for (var i = 0; i < list.length; i++) {
                    if (list[i].status === 'COMPLETED') completed.push(list[i]);
                }
                return completed;
            });
        },

        /** Inicia novo ciclo de cultura (backend auto-gera nome e data) */
        startCycle: function(fieldId) {
            return ApiClient.post('/fields/' + fieldId + '/cycles', {});
        },

        /** Encerra ciclo ativo (backend define endDate = hoje) */
        endCycle: function(cycleId) {
            return ApiClient.put('/cycles/' + cycleId + '/finalize', {});
        }
    };

})();

window.CycleService = CycleService;
```

**Step 2: Commit**

```bash
git add js/services/modules/cycle-service.js
git commit -m "refactor(cycle-service): align with backend contract, remove dead code"
```

---

## Task 4: Frontend — Update field-detail.js (Cycle Handlers)

**Files:**
- Modify: `/home/carlos-garcia/safralogic-frontend-main/js/pages/field-detail.js`
- Modify: `/home/carlos-garcia/safralogic-frontend-main/views/field-detail.html`

**Step 1: Fix status comparison in loadPageData**

In `field-detail.js` around line 137, change:

```javascript
// BEFORE (line 137)
if (allCycles[i].status === 'active') {

// AFTER
if (allCycles[i].status === 'ACTIVE') {
```

**Step 2: Fix fallback cycle status**

Around line 147, change the fallback cycle status:

```javascript
// BEFORE (line 147)
status: 'active'

// AFTER
status: 'ACTIVE'
```

**Step 3: Simplify "Iniciar Ciclo" handler**

Replace the handler block (lines 331-360) with:

```javascript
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
```

**Step 4: Simplify "Encerrar Ciclo" handler**

Replace the handler block (lines 301-327) with:

```javascript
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
```

**Step 5: Update HTML — newCycleModal becomes confirmation**

Replace the modal body in `views/field-detail.html` (lines 1049-1074) with:

```html
                <div class="modal-body py-4">
                    <div class="text-center">
                        <i class="fas fa-seedling text-success fa-3x mb-3"></i>
                        <p class="mb-1">Deseja iniciar uma nova safra para este talhão?</p>
                        <p class="text-muted small">O ciclo será criado automaticamente com base na cultura cadastrada no talhão.</p>
                    </div>
                </div>
```

**Step 6: Commit**

```bash
git add js/pages/field-detail.js views/field-detail.html
git commit -m "feat(field-detail): simplify cycle modals for backend integration"
```

---

## Task 5: Frontend — Rewrite VisitService with Mappers

**Files:**
- Modify: `/home/carlos-garcia/safralogic-frontend-main/js/services/modules/visit-service.js`

**Step 1: Rewrite visit-service.js**

```javascript
/**
 * SafraLogic — VisitService
 * Serviço de domínio para operações com Visitas Técnicas.
 * Conectado ao backend: /fields/{fieldId}/visits, /visits/{id}
 */
var VisitService = (function() {
    'use strict';

    // Mapeia tipo do backend (PEST/DISEASE/DEFICIENCY) para frontend (praga/doenca/deficiencia)
    var TYPE_FROM_BACKEND = {
        'PEST': 'praga',
        'DISEASE': 'doenca',
        'DEFICIENCY': 'deficiencia'
    };

    /** Mapeia um diagnóstico do formato backend para frontend */
    function mapDiagnosticoFromBackend(d) {
        if (!d) return null;
        return {
            id: d.agrilibraryId,
            nome: d.nome || '',
            tipo: TYPE_FROM_BACKEND[d.tipo] || d.tipo || '',
            nivel: d.nivel || ''
        };
    }

    /** Converte HH:MM:SS para HH:MM */
    function stripSeconds(timeStr) {
        if (!timeStr) return '';
        var parts = timeStr.split(':');
        if (parts.length >= 2) return parts[0] + ':' + parts[1];
        return timeStr;
    }

    /** Mapeia uma visita do formato backend para frontend */
    function mapFromBackend(visit) {
        if (!visit) return null;
        return {
            id: visit.id,
            fieldId: visit.fieldId,
            cycleId: visit.cycleId,
            title: visit.title || '',
            date: visit.date || '',
            horaInicio: stripSeconds(visit.horaInicio),
            horaFim: stripSeconds(visit.horaFim),
            diagnostico: visit.diagnostico || '',
            atividades: visit.atividades || '',
            proximasEtapas: visit.proximasEtapas || '',
            diagnosticos: Array.isArray(visit.diagnosticos)
                ? visit.diagnosticos.map(mapDiagnosticoFromBackend)
                : [],
            fotos: Array.isArray(visit.fotos)
                ? visit.fotos.map(function(url) {
                    return { id: url, dataUrl: url, fileName: url.split('/').pop() || 'foto.jpg', mimeType: 'image/jpeg', sizeBytes: 0, createdAt: visit.createdAt || '', fieldName: '' };
                })
                : [],
            status: visit.status || 'OPEN',
            createdAt: visit.createdAt || '',
            updatedAt: visit.updatedAt || ''
        };
    }

    /** Mapeia diagnósticos do formato frontend para backend */
    function mapDiagnosticosToBackend(diagnosticos) {
        if (!Array.isArray(diagnosticos)) return [];
        return diagnosticos.map(function(d) {
            return {
                agrilibraryId: d.id,
                nivel: (d.nivel || '').toUpperCase()
            };
        });
    }

    /** Monta o body de criação (sem fotos, horaInicio, horaFim, cycleId) */
    function mapCreateToBackend(data) {
        return {
            title: data.title,
            date: data.date,
            diagnostico: data.diagnostico || '',
            atividades: data.atividades || '',
            proximasEtapas: data.proximasEtapas || '',
            diagnosticos: mapDiagnosticosToBackend(data.diagnosticos)
        };
    }

    /** Monta o body de update (sem fotos, horaFim) */
    function mapUpdateToBackend(data) {
        return {
            title: data.title,
            diagnostico: data.diagnostico || '',
            atividades: data.atividades || '',
            proximasEtapas: data.proximasEtapas || '',
            diagnosticos: mapDiagnosticosToBackend(data.diagnosticos)
        };
    }

    return {
        /** Lista visitas de um talhão (todas, sem limite de paginação) */
        getByField: function(fieldId) {
            return ApiClient.get('/fields/' + fieldId + '/visits?size=1000').then(function(res) {
                var list = res && res.content ? res.content : (Array.isArray(res) ? res : []);
                return list.map(mapFromBackend);
            });
        },

        /** Busca visita por ID */
        getById: function(id) {
            return ApiClient.get('/visits/' + id).then(mapFromBackend);
        },

        /** Cria nova visita vinculada a um talhão (sem fotos — upload separado) */
        create: function(fieldId, data) {
            return ApiClient.post('/fields/' + fieldId + '/visits', mapCreateToBackend(data)).then(mapFromBackend);
        },

        /** Atualiza visita existente (sem fotos, sem horaFim) */
        update: function(id, data) {
            return ApiClient.put('/visits/' + id, mapUpdateToBackend(data)).then(mapFromBackend);
        },

        /** Finaliza visita (define horaFim = agora no servidor) */
        finalize: function(id) {
            return ApiClient.put('/visits/' + id + '/finalize', {}).then(mapFromBackend);
        },

        /**
         * Faz upload de uma foto para a visita (multipart/form-data).
         * @param {number} visitId
         * @param {File} file - Arquivo de imagem do input
         * @returns {Promise} VisitResponse atualizada
         */
        uploadPhoto: function(visitId, file) {
            var formData = new FormData();
            formData.append('file', file);
            return ApiClient.upload('/visits/' + visitId + '/photos', formData).then(mapFromBackend);
        },

        /** Remove visita (soft delete no backend, retorna 204) */
        delete: function(id) {
            return ApiClient.del('/visits/' + id);
        }
    };

})();

window.VisitService = VisitService;
```

**Step 2: Commit**

```bash
git add js/services/modules/visit-service.js
git commit -m "feat(visit-service): add backend mapping layer, finalize, and photo upload"
```

---

## Task 6: Frontend — Update field-detail-visits.js (Save Handler + Photos)

**Files:**
- Modify: `/home/carlos-garcia/safralogic-frontend-main/js/pages/field-detail-visits.js`

**Step 1: Update the save handler (around line 907-970)**

The current save handler sends `horaInicio`, `horaFim`, `fotos`, and `cycleId` in the data. Replace the data construction and save logic:

```javascript
    // ===== HANDLER: SALVAR VISITA =====

    var saveVisitBtn = document.getElementById('visitModalSubmitBtn');
    if (saveVisitBtn) {
        saveVisitBtn.addEventListener('click', function() {
            var inHistory = state.currentCycle && state.viewFilter !== state.currentCycle.id;
            if (inHistory) {
                NotificationSystem.warning('Não é permitido editar visitas em ciclos históricos.', 'Somente Leitura');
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
                atividades: document.getElementById('visitActivities').value.trim(),
                diagnostico: document.getElementById('visitDiagnosis').value,
                diagnosticos: selectedDiagnostics.slice(),
                proximasEtapas: document.getElementById('visitNextSteps').value.trim()
            };

            var savePromise;
            if (state.visitEditMode && state.editingVisitId) {
                savePromise = VisitService.update(state.editingVisitId, data);
            } else {
                savePromise = VisitService.create(state.fieldId, data);
            }

            savePromise
                .then(function(result) {
                    // Upload das fotos novas (apenas no create ou se há fotos pendentes)
                    var photosToUpload = [];
                    for (var i = 0; i < draftVisitPhotos.length; i++) {
                        if (draftVisitPhotos[i].rawFile) {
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
```

**Step 2: Update handlePhotoFiles to keep raw File reference**

In `handlePhotoFiles` (around line 296-308), update the photo object creation to keep the raw File reference for later upload:

```javascript
        // Inside readPromises mapping (around line 296)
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
                    rawFile: file   // <-- NOVO: preserva File para upload MinIO
                };
            });
        });
```

**Step 3: Update renderPhotoPreviewGrid to handle URL-based photos**

In `renderPhotoPreviewGrid` (around line 189), the `src` attribute uses `photo.dataUrl`. Since backend photos are URLs (not base64), the `mapFromBackend` in VisitService already maps them to `dataUrl` field, so this works as-is.

**Step 4: Add "Finalizar Visita" button logic**

In the visit timeline rendering, add a "Finalizar" button for visits with `status === 'OPEN'`. This should be added where the existing edit/view buttons are rendered. Find the section that renders action buttons in the timeline items and add:

```javascript
// After the existing edit button in timeline rendering
if (visit.status === 'OPEN') {
    actionsHtml += '<button class="btn btn-sm btn-outline-success rounded-pill me-1" '
        + 'data-finalize-visit="' + visit.id + '" title="Finalizar Visita">'
        + '<i class="fas fa-check me-1"></i>Finalizar</button>';
}
```

Then add the event delegation handler (near the end, before `FD.renderVisits = renderVisits`):

```javascript
    // ===== HANDLER: FINALIZAR VISITA =====
    document.addEventListener('click', function(e) {
        var btn = e.target.closest('[data-finalize-visit]');
        if (!btn) return;
        var visitId = btn.getAttribute('data-finalize-visit');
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
```

**Step 5: Remove horaInicio and horaFim fields from the visit modal form**

In the visit modal form inputs (around the `visitTimeStart` and `visitTimeEnd` inputs), the horaInicio and horaFim inputs should be hidden or removed from the form. Since horaInicio is auto-set by backend and horaFim comes from finalize, they should be display-only in the timeline, not editable in the form.

Option: Keep them in the form as readonly display fields (showing what the backend returned), or hide them entirely. The simplest approach: make them readonly with `disabled` attribute when creating, and show them as read-only when editing. Or just hide the fields from the creation form and show them only in the timeline view.

Simplest: remove `horaInicio` and `horaFim` from the form data construction (already done in Step 1), and mark the HTML inputs as `disabled` in the modal.

**Step 6: Commit**

```bash
git add js/pages/field-detail-visits.js
git commit -m "feat(field-detail-visits): integrate backend create/update/finalize/photo-upload flow"
```

---

## Task 7: Frontend — Verify Mock Toggle and E2E Test

**Files:**
- Verify: `/home/carlos-garcia/safralogic-frontend-main/js/services/api-client.js` (line ~12)

**Step 1: Verify USE_MOCK is false**

In `api-client.js`, confirm `USE_MOCK: false` (should already be false).

**Step 2: Start backend and test manually**

```bash
cd /home/carlos-garcia/safra-logic-backend && ./mvnw spring-boot:run
```

Then open the frontend in the browser and:
1. Navigate to a field detail page
2. Click "Iniciar Nova Safra" — should show confirmation dialog
3. Confirm — cycle should be created (check Network tab for 201 response)
4. Create a visit — should send correct payload without fotos/hora
5. Upload a photo in the visit — should call `/visits/{id}/photos`
6. Click "Finalizar" on the visit — should call `/visits/{id}/finalize`
7. End the cycle — should call `/cycles/{id}/finalize`

**Step 3: Final commit**

```bash
git add -A
git commit -m "feat: complete cycle and visit backend integration"
```

---

## Summary of Changes

| # | Scope | File | Change |
|---|-------|------|--------|
| 1 | Backend | DiagnosticoItemResponse.java | Add `nome`, `tipo` fields |
| 1 | Backend | VisitApiMapper.java | Enrich diagnostics from AgriLibrary |
| 2 | Frontend | api-client.js | Add `upload()` for multipart |
| 3 | Frontend | cycle-service.js | Remove dead code, simplify startCycle/endCycle |
| 4 | Frontend | field-detail.js | Fix status casing, simplify cycle handlers |
| 4 | Frontend | field-detail.html | New cycle modal → confirmation |
| 5 | Frontend | visit-service.js | Full mapping layer, finalize(), uploadPhoto() |
| 6 | Frontend | field-detail-visits.js | New save flow, photo upload, finalize button |
