# Backend Integration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Connect the SafraLogic frontend to the real Spring Boot backend at `localhost:8082` by fixing the one broken service and stubbing the four services without backend equivalents.

**Architecture:** The `ApiClient` is already configured (`USE_MOCK: false`, `BASE_URL: http://localhost:8082/api/v1`). Seven services already work correctly. The only real work is: (1) fix `catalog-service.js` which calls the wrong URL and has no DTO mappers; (2) stub four services (visit, cycle, soil-analysis, report) so pages load with empty state instead of crashing with 404 errors.

**Tech Stack:** Vanilla JS (ES5 + IIFE pattern), no test runner — verification is done by inspecting browser network tab and console.

---

## Context: Services Already Working (DO NOT TOUCH)

These files are already correctly integrated and must **not** be modified:
- `js/services/api-client.js`
- `js/services/modules/auth-service.js`
- `js/services/modules/producer-service.js`
- `js/services/modules/property-service.js`
- `js/services/modules/farm-service.js`
- `js/services/modules/field-service.js`
- `js/services/modules/operation-service.js`
- `js/services/modules/weather-service.js`

---

## Task 1: Fix catalog-service.js

The catalog service calls `/diagnostics` (doesn't exist in backend) and sends/receives raw frontend fields without mapping. Backend endpoint is `/agricultural-libraries` with shape `{id, name, type: PEST|DISEASE|DEFICIENCY}`. Frontend expects `{id, nome, tipo: praga|doenca|deficiencia}`.

**Files:**
- Modify: `js/services/modules/catalog-service.js`

**Step 1: Read the current file to confirm the starting state**

Open `js/services/modules/catalog-service.js`. Confirm it uses `/diagnostics` and has no mappers.

**Step 2: Replace the full file content**

Replace the entire `catalog-service.js` with:

```javascript
/**
 * SafraLogic — CatalogService
 * Serviço de domínio para gerenciamento da Biblioteca Agrícola (Diagnósticos).
 * Conectado ao endpoint real: /agricultural-libraries
 */
var CatalogService = (function() {
    'use strict';

    var RESOURCE = '/agricultural-libraries';

    // Mapeia tipo do backend (PEST/DISEASE/DEFICIENCY) para o frontend (praga/doenca/deficiencia)
    var TYPE_FROM_BACKEND = {
        'PEST': 'praga',
        'DISEASE': 'doenca',
        'DEFICIENCY': 'deficiencia'
    };

    // Mapeia tipo do frontend (praga/doenca/deficiencia) para o backend (PEST/DISEASE/DEFICIENCY)
    var TYPE_TO_BACKEND = {
        'praga': 'PEST',
        'doenca': 'DISEASE',
        'deficiencia': 'DEFICIENCY'
    };

    function mapFromBackend(item) {
        if (!item) return null;
        return {
            id: item.id,
            nome: item.name,
            tipo: TYPE_FROM_BACKEND[item.type] || item.type
        };
    }

    function mapToBackend(data) {
        return {
            name: data.nome || data.name,
            type: TYPE_TO_BACKEND[data.tipo] || data.tipo
        };
    }

    return {
        /** Lista todos os diagnósticos (pragas, doenças, deficiências) */
        getAll: function() {
            return ApiClient.get(RESOURCE + '?size=1000').then(function(res) {
                var list = res.content || res;
                if (Array.isArray(list)) {
                    return list.map(mapFromBackend);
                }
                return [];
            });
        },

        /** Busca diagnóstico por ID */
        getById: function(id) {
            return ApiClient.get(RESOURCE + '/' + id).then(mapFromBackend);
        },

        /** Filtra por tipo: 'praga', 'doenca', 'deficiencia' */
        getByType: function(tipo) {
            return this.getAll().then(function(all) {
                var filtered = [];
                for (var i = 0; i < all.length; i++) {
                    if (all[i].tipo === tipo) filtered.push(all[i]);
                }
                return filtered;
            });
        },

        /** Cria novo diagnóstico */
        create: function(data) {
            return ApiClient.post(RESOURCE, mapToBackend(data)).then(mapFromBackend);
        },

        /** Atualiza diagnóstico existente */
        update: function(id, data) {
            return ApiClient.put(RESOURCE + '/' + id, mapToBackend(data)).then(mapFromBackend);
        },

        /** Remove diagnóstico */
        delete: function(id) {
            return ApiClient.del(RESOURCE + '/' + id);
        }
    };

})();

window.CatalogService = CatalogService;
```

**Step 3: Verify manually**

With the backend running at `localhost:8082`:
1. Open `views/catalog.html` in browser
2. Open DevTools → Network tab
3. Confirm requests go to `http://localhost:8082/api/v1/agricultural-libraries`
4. Confirm the catalog list renders (pragas, doenças, deficiências)
5. Try creating a new item — confirm request body has `{name: "...", type: "PEST"}` (not `{nome, tipo}`)

**Step 4: Commit**

```bash
git add js/services/modules/catalog-service.js
git commit -m "fix: connect catalog service to /agricultural-libraries with DTO mappers"
```

---

## Task 2: Stub visit-service.js

The visit module has no backend equivalent. All read operations must return empty arrays silently. Write operations should reject with a friendly message so if any page calls them, the error handler shows a proper notification.

**Files:**
- Modify: `js/services/modules/visit-service.js`

**Step 1: Replace the full file content**

```javascript
/**
 * SafraLogic — VisitService
 * Serviço de domínio para operações com Visitas Técnicas.
 * STATUS: Módulo em desenvolvimento — backend não disponível.
 * Retorna dados vazios para manter a UI estável.
 */
var VisitService = (function() {
    'use strict';

    var NOT_AVAILABLE = Promise.reject(new Error('Módulo de Visitas Técnicas em desenvolvimento.'));

    return {
        getAll: function() {
            return Promise.resolve([]);
        },

        getById: function(id) {
            return Promise.resolve(null);
        },

        getByField: function(fieldId) {
            return Promise.resolve([]);
        },

        create: function(fieldId, data) {
            return Promise.reject(new Error('Módulo de Visitas Técnicas em desenvolvimento.'));
        },

        update: function(id, data) {
            return Promise.reject(new Error('Módulo de Visitas Técnicas em desenvolvimento.'));
        },

        delete: function(id) {
            return Promise.reject(new Error('Módulo de Visitas Técnicas em desenvolvimento.'));
        }
    };

})();

window.VisitService = VisitService;
```

**Step 2: Verify manually**

1. Open `views/field-detail.html?field=1&...` in browser
2. Confirm the page loads without console errors
3. Confirm the Visitas tab shows an empty state (no crashes)

**Step 3: Commit**

```bash
git add js/services/modules/visit-service.js
git commit -m "fix: stub visit-service — no backend endpoint yet"
```

---

## Task 3: Stub cycle-service.js

Same rationale as visits — no backend endpoint for crop cycles.

**Files:**
- Modify: `js/services/modules/cycle-service.js`

**Step 1: Replace the full file content**

```javascript
/**
 * SafraLogic — CycleService
 * Serviço de domínio para gerenciamento de Ciclos de Cultura.
 * STATUS: Módulo em desenvolvimento — backend não disponível.
 * Retorna dados vazios para manter a UI estável.
 */
var CycleService = (function() {
    'use strict';

    return {
        getAll: function() {
            return Promise.resolve([]);
        },

        getById: function(id) {
            return Promise.resolve(null);
        },

        getByField: function(fieldId) {
            return Promise.resolve([]);
        },

        getActiveCycle: function(fieldId) {
            return Promise.resolve(null);
        },

        getHistory: function(fieldId) {
            return Promise.resolve([]);
        },

        startCycle: function(fieldId, data) {
            return Promise.reject(new Error('Módulo de Safras em desenvolvimento.'));
        },

        endCycle: function(cycleId, data) {
            return Promise.reject(new Error('Módulo de Safras em desenvolvimento.'));
        },

        delete: function(id) {
            return Promise.reject(new Error('Módulo de Safras em desenvolvimento.'));
        }
    };

})();

window.CycleService = CycleService;
```

**Step 2: Verify manually**

1. Open `views/field-detail.html` in browser
2. Confirm the Safra/Ciclo section loads without errors (shows empty state)

**Step 3: Commit**

```bash
git add js/services/modules/cycle-service.js
git commit -m "fix: stub cycle-service — no backend endpoint yet"
```

---

## Task 4: Stub soil-analysis-service.js

No backend endpoint for soil analysis. The `uploadPdf` method was a local simulation — it should also be stubbed.

**Files:**
- Modify: `js/services/modules/soil-analysis-service.js`

**Step 1: Replace the full file content**

```javascript
/**
 * SafraLogic — SoilAnalysisService
 * Serviço de domínio para operações de Análise de Solo.
 * STATUS: Módulo em desenvolvimento — backend não disponível.
 * Retorna dados vazios para manter a UI estável.
 */
var SoilAnalysisService = (function() {
    'use strict';

    return {
        getByField: function(fieldId) {
            return Promise.resolve([]);
        },

        uploadPdf: function(fieldId, file) {
            return Promise.reject(new Error('Módulo de Análise de Solo em desenvolvimento.'));
        },

        create: function(fieldId, data) {
            return Promise.reject(new Error('Módulo de Análise de Solo em desenvolvimento.'));
        },

        update: function(id, data) {
            return Promise.reject(new Error('Módulo de Análise de Solo em desenvolvimento.'));
        },

        delete: function(id) {
            return Promise.reject(new Error('Módulo de Análise de Solo em desenvolvimento.'));
        }
    };

})();

window.SoilAnalysisService = SoilAnalysisService;
```

**Step 2: Verify manually**

1. Open `views/field-detail.html` in browser
2. Confirm the Análise de Solo tab loads without errors (shows empty state)

**Step 3: Commit**

```bash
git add js/services/modules/soil-analysis-service.js
git commit -m "fix: stub soil-analysis-service — no backend endpoint yet"
```

---

## Task 5: Stub report-service.js

No backend endpoint for reports.

**Files:**
- Modify: `js/services/modules/report-service.js`

**Step 1: Replace the full file content**

```javascript
/**
 * SafraLogic — ReportService
 * Serviço de domínio para geração, persistência e envio de relatórios.
 * STATUS: Módulo em desenvolvimento — backend não disponível.
 * Retorna dados vazios para manter a UI estável.
 */
var ReportService = (function() {
    'use strict';

    return {
        getAll: function() {
            return Promise.resolve([]);
        },

        getById: function(id) {
            return Promise.resolve(null);
        },

        create: function(data) {
            return Promise.reject(new Error('Módulo de Relatórios em desenvolvimento.'));
        },

        update: function(id, data) {
            return Promise.reject(new Error('Módulo de Relatórios em desenvolvimento.'));
        },

        delete: function(id) {
            return Promise.reject(new Error('Módulo de Relatórios em desenvolvimento.'));
        },

        getAllSends: function() {
            return Promise.resolve([]);
        },

        getSendsByReport: function(reportId) {
            return Promise.resolve([]);
        },

        createSend: function(reportId, data) {
            return Promise.reject(new Error('Módulo de Relatórios em desenvolvimento.'));
        }
    };

})();

window.ReportService = ReportService;
```

**Step 2: Verify manually**

1. Open `views/reports.html` in browser
2. Confirm the page loads without errors (shows empty report list)

**Step 3: Commit**

```bash
git add js/services/modules/report-service.js
git commit -m "fix: stub report-service — no backend endpoint yet"
```

---

## Final Verification Checklist

With the backend running at `localhost:8082`:

- [ ] `index.html` — login with real credentials works, tokens are stored
- [ ] `dashboard.html` — loads producers/farms/fields/operations from real backend, no console errors
- [ ] `views/producer-detail.html?producer=<id>` — loads producer data and farm list from real backend
- [ ] `views/catalog.html` — loads agricultural library items from real backend (`/agricultural-libraries`)
- [ ] `views/field-detail.html` — loads field data from real backend; visits/cycles/soil tabs show empty state without errors
- [ ] `views/reports.html` — shows empty report list without errors
- [ ] Network tab: zero requests to `/diagnostics`, `/visits`, `/cycles`, `/soil_analyses`, `/reports`
