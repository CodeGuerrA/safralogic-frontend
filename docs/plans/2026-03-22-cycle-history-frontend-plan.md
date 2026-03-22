# Cycle History Frontend Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a cycle selector panel to `field-detail.html` that lets the user browse visits, operations, and soil analyses of any historical cycle without leaving the page.

**Architecture:** New module `field-detail-cycle-panel.js` follows the existing submodule pattern (IIFE, reads `window.FieldDetail` namespace, registers a callback). Existing submodules (`field-detail-visits.js`, `field-detail-operations.js`, `field-detail-soil-analysis.js`) are **not modified**. State changes flow through `window.FieldDetail.state`.

**Tech Stack:** Vanilla JS (ES5 IIFE pattern), Bootstrap 5, HTML, CSS. No build step. No test framework — verification is manual in browser.

---

## Data Flow: Selecting a Historical Cycle

```
User clicks cycle in panel
  ↓
field-detail-cycle-panel.js: selectCycle(cycle)
  ↓ sets state.viewFilter = cycle.id (Number)
  ↓ sets state.selectedCycleId, state.selectedCycleName
  ↓
  [isActive=true] → restore state.visitsData/_cachedSoilData from cache
  [isActive=false] → Promise.all([
      CycleService.getVisits(id)       → state.visitsData
      CycleService.getSoilAnalyses(id) → state.soilAnalysesData
  ])
  ↓
  FD.renderVisits(true)        ← filters state.visitsData by state.viewFilter
  FD.renderSoilAnalyses()      ← reads state.soilAnalysesData (all items shown)
  FD.loadOperations()          ← re-fetches field ops, filters by state.viewFilter
```

---

## Task 1: Add 4 new methods to `cycle-service.js`

**Files:**
- Modify: `js/services/modules/cycle-service.js`

**Step 1: Add methods after `endCycle`**

In `cycle-service.js`, replace the closing `};` of the return object with:

```javascript
        /** Encerra ciclo ativo (backend define endDate = hoje) */
        endCycle: function(cycleId) {
            return ApiClient.put('/cycles/' + cycleId + '/finalize', {});
        },

        /** Retorna ciclo pelo ID */
        getCycleById: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId);
        },

        /** Retorna visitas de um ciclo */
        getVisits: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/visits?size=1000');
        },

        /** Retorna operações de um ciclo */
        getOperations: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/operations?size=1000');
        },

        /** Retorna análises de solo de um ciclo */
        getSoilAnalyses: function(cycleId) {
            return ApiClient.get('/cycles/' + cycleId + '/soil-analyses?size=1000');
        }
    };
```

**Step 2: Manual verify**

Open browser console and run:
```javascript
CycleService.getVisits(1).then(console.log).catch(console.error);
```
Expected: network request to `/cycles/1/visits?size=1000` (may 404 if id doesn't exist — that's OK, confirms method exists).

**Step 3: Commit**

```bash
git add js/services/modules/cycle-service.js
git commit -m "feat: add getCycleById, getVisits, getOperations, getSoilAnalyses to CycleService"
```

---

## Task 2: Extend `field-detail.js` state and lifecycle

**Files:**
- Modify: `js/pages/field-detail.js`

**Step 1: Add new state fields**

Find the `var state = {` block (line 22). Add after `editingVisitIndex: null`:

```javascript
        editingVisitIndex: null,
        // Cycle history selection
        selectedCycleId: null,
        selectedCycleName: '',
        _cachedVisitsData: null,
        _cachedSoilData: null
```

**Step 2: Expose `renderCyclePanel` in the namespace**

Find `window.FieldDetail = {` (line 45). Add after `loadOperations: null`:

```javascript
        loadOperations: null,
        renderCyclePanel: null
```

**Step 3: Cache initial data and initialise `selectedCycleId` in `loadPageData`**

In `loadPageData`, find the block that sets `state.visitsData` and `state.soilAnalysesData` (around lines 133–135):

```javascript
            state.visitsData = results[0] || [];
            var allCycles = results[1] || [];
            state.soilAnalysesData = results[2] || [];
```

Replace with:

```javascript
            state.visitsData = results[0] || [];
            var allCycles = results[1] || [];
            state.soilAnalysesData = results[2] || [];

            // Cache for restoring when user re-selects the active cycle
            state._cachedVisitsData = state.visitsData.slice();
            state._cachedSoilData = state.soilAnalysesData.slice();
```

**Step 4: Set `selectedCycleId` and call `renderCyclePanel` after data loads**

In `loadPageData`, find the final block after the view-filter is set (around line 168):

```javascript
            if (window.FieldDetail.renderVisits) window.FieldDetail.renderVisits(true);
            if (window.FieldDetail.renderSoilAnalyses) window.FieldDetail.renderSoilAnalyses();
            if (window.FieldDetail.loadOperations) window.FieldDetail.loadOperations();
```

Add after `loadOperations` call:

```javascript
            if (window.FieldDetail.renderVisits) window.FieldDetail.renderVisits(true);
            if (window.FieldDetail.renderSoilAnalyses) window.FieldDetail.renderSoilAnalyses();
            if (window.FieldDetail.loadOperations) window.FieldDetail.loadOperations();

            // Set initial selection to active cycle (or null)
            state.selectedCycleId = state.currentCycle ? state.currentCycle.id : null;
            state.selectedCycleName = state.currentCycle ? state.currentCycle.name : '';
            if (window.FieldDetail.renderCyclePanel) window.FieldDetail.renderCyclePanel();
```

**Step 5: Manual verify**

Open browser console on `field-detail.html`:
```javascript
console.log(window.FieldDetail.state.selectedCycleId);   // active cycleId or null
console.log(window.FieldDetail.state._cachedVisitsData);  // array of visits
console.log(window.FieldDetail.renderCyclePanel);         // null for now — OK
```

**Step 6: Commit**

```bash
git add js/pages/field-detail.js
git commit -m "feat: extend FieldDetail state with cycle selection and cache fields"
```

---

## Task 3: Add 2-column layout + cycle badge to `field-detail.html`

**Files:**
- Modify: `views/field-detail.html`
- Modify: `css/field-detail.css`

### 3a — HTML: wrap tabs in 2-column layout

Find this line (line 185):
```html
                <!-- Abas: Visitas e Manejo -->
                <div class="field-tabs">
```

Replace the **entire block** from `<!-- Abas: Visitas e Manejo -->` up to (and including) the matching `</div>` that closes `<div class="field-tabs">` with the following 2-column wrapper:

```html
                <!-- Cycle History Layout: left panel + right tabs -->
                <div class="cycle-history-layout">

                    <!-- Left: Cycle Panel -->
                    <div class="cycle-panel-column" id="cyclePanel">
                        <!-- Rendered by field-detail-cycle-panel.js -->
                    </div>

                    <!-- Right: Tabs Area -->
                    <div class="cycle-tabs-column">

                        <!-- Viewing badge (shown when any cycle is selected) -->
                        <div class="cycle-viewing-badge d-none mb-3" id="viewingCycleBadge">
                            <i class="fas fa-eye me-1"></i>
                            <span>Visualizando:</span>
                            <strong id="viewingCycleLabel"></strong>
                        </div>

                        <!-- Abas: Visitas e Manejo (unchanged) -->
                        <div class="field-tabs">
                            <!-- [paste the full existing field-tabs content here unchanged] -->
                        </div>

                    </div><!-- /cycle-tabs-column -->

                </div><!-- /cycle-history-layout -->
```

**Important:** The content inside `<div class="field-tabs">` (nav tabs + tab panes) stays **unchanged**. Only the outer wrapper changes.

### 3b — CSS: add cycle panel styles to `field-detail.css`

Append to the **end** of `css/field-detail.css`:

```css
/* ===== CYCLE HISTORY LAYOUT ===== */

.cycle-history-layout {
    display: flex;
    gap: 1.5rem;
    align-items: flex-start;
}

.cycle-panel-column {
    flex: 0 0 220px;
    min-width: 0;
}

.cycle-tabs-column {
    flex: 1 1 0;
    min-width: 0;
}

/* Cycle panel list */
.cycle-panel-header {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--color-text-muted, #6B7280);
    padding: 0.5rem 0.75rem;
}

.cycle-panel-item {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 0.6rem 0.75rem;
    border-radius: 0.5rem;
    cursor: pointer;
    transition: background 0.15s ease;
    border: 1px solid transparent;
}

.cycle-panel-item:hover {
    background-color: #F3F4F6;
}

.cycle-panel-item.selected {
    background-color: #EFF6FF;
    border-color: #BFDBFE;
}

.cycle-panel-indicator {
    display: flex;
    align-items: center;
    padding-top: 0.25rem;
}

.cycle-panel-name {
    font-size: 0.875rem;
    font-weight: 500;
    color: #111827;
    display: block;
}

.cycle-panel-dates {
    font-size: 0.75rem;
    color: #6B7280;
    margin-top: 0.1rem;
}

/* Viewing badge above tabs */
.cycle-viewing-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    background-color: #EFF6FF;
    border: 1px solid #BFDBFE;
    border-radius: 0.5rem;
    padding: 0.35rem 0.75rem;
    font-size: 0.82rem;
    color: #1D4ED8;
}

.cycle-viewing-badge.historical {
    background-color: #F9FAFB;
    border-color: #D1D5DB;
    color: #374151;
}

/* Responsive: stack on mobile */
@media (max-width: 768px) {
    .cycle-history-layout {
        flex-direction: column;
    }
    .cycle-panel-column {
        flex: 0 0 auto;
        width: 100%;
    }
}
```

**Step: Manual verify layout**

Open `field-detail.html` in browser. Confirm:
- Left column (~220px) visible with "Renderizado por..." placeholder
- Right column holds tabs unchanged
- Viewing badge area visible (hidden by default with `d-none`)
- No layout breakage at < 768px

**Step: Commit**

```bash
git add views/field-detail.html css/field-detail.css
git commit -m "feat: add 2-column cycle history layout and viewing badge to field-detail"
```

---

## Task 4: Create `field-detail-cycle-panel.js`

**Files:**
- Create: `js/pages/field-detail-cycle-panel.js`

**Step 1: Create the file**

```javascript
// SafraLogic - Módulo do Painel de Ciclos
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

    function getAllCycles() {
        var cycles = [];
        if (state.currentCycle) cycles.push(state.currentCycle);
        var history = state.cyclesHistory || [];
        for (var i = 0; i < history.length; i++) cycles.push(history[i]);
        return cycles;
    }

    // ===== RENDERIZAÇÃO DO PAINEL =====

    function renderCyclePanel() {
        var container = document.getElementById('cyclePanel');
        if (!container) return;

        var cycles = getAllCycles();

        if (cycles.length === 0) {
            container.innerHTML = '<p class="text-muted small px-2 mt-2">Nenhum ciclo registrado.</p>';
            return;
        }

        var html = '<div class="cycle-panel-header">Ciclos</div>';
        html += '<div class="cycle-panel-list">';

        for (var i = 0; i < cycles.length; i++) {
            var cycle = cycles[i];
            var isActive = cycle.status === 'ACTIVE';
            var isSelected = cycle.id === state.selectedCycleId;
            var dateRange = formatCycleDates(cycle);

            html += '<div class="cycle-panel-item' + (isSelected ? ' selected' : '') + '" data-cycle-id="' + cycle.id + '">';
            html += '<div class="cycle-panel-indicator">';
            if (isActive) {
                html += '<i class="fas fa-circle text-success" style="font-size:0.45rem; margin-top:0.3rem;"></i>';
            } else {
                html += '<i class="far fa-circle text-muted" style="font-size:0.45rem; margin-top:0.3rem;"></i>';
            }
            html += '</div>';
            html += '<div class="flex-grow-1">';
            html += '<span class="cycle-panel-name">' + (cycle.name || 'Ciclo ' + cycle.id) + '</span>';
            if (isActive) {
                html += '<span class="badge bg-success bg-opacity-10 text-success ms-1" style="font-size:0.65rem;">Ativo</span>';
            }
            if (dateRange) {
                html += '<div class="cycle-panel-dates">' + dateRange + '</div>';
            }
            html += '</div>';
            html += '</div>';
        }

        html += '</div>';
        container.innerHTML = html;

        // Bind click events
        var items = container.querySelectorAll('.cycle-panel-item');
        for (var j = 0; j < items.length; j++) {
            (function(el) {
                el.addEventListener('click', function() {
                    var cycleId = parseInt(el.getAttribute('data-cycle-id'), 10);
                    var cycles = getAllCycles();
                    for (var k = 0; k < cycles.length; k++) {
                        if (cycles[k].id === cycleId) {
                            selectCycle(cycles[k]);
                            return;
                        }
                    }
                });
            })(items[j]);
        }
    }

    // ===== SELEÇÃO DE CICLO =====

    function selectCycle(cycle) {
        var isActive = cycle.status === 'ACTIVE';

        // Update shared state
        state.selectedCycleId = cycle.id;
        state.selectedCycleName = cycle.name || '';
        state.viewFilter = cycle.id;

        // Re-render panel to update selected highlight
        renderCyclePanel();

        // Update viewing badge
        updateViewingBadge(cycle);

        // Toggle action buttons
        toggleActionButtons(isActive);

        if (isActive) {
            // Restore cached data from initial page load
            state.visitsData = (state._cachedVisitsData || []).slice();
            state.soilAnalysesData = (state._cachedSoilData || []).slice();
            callRenderCallbacks();
        } else {
            // Fetch cycle-specific data in parallel
            Promise.all([
                CycleService.getVisits(cycle.id).catch(function(err) {
                    console.error('Erro ao buscar visitas do ciclo:', err);
                    return [];
                }),
                CycleService.getSoilAnalyses(cycle.id).catch(function(err) {
                    console.error('Erro ao buscar análises do ciclo:', err);
                    return [];
                })
            ]).then(function(results) {
                state.visitsData = results[0] || [];
                state.soilAnalysesData = results[1] || [];
                callRenderCallbacks();
            });
        }
    }

    function callRenderCallbacks() {
        if (FD.renderVisits) FD.renderVisits(true);
        if (FD.renderSoilAnalyses) FD.renderSoilAnalyses();
        if (FD.loadOperations) FD.loadOperations();
    }

    // ===== BADGE DE VISUALIZAÇÃO =====

    function updateViewingBadge(cycle) {
        var badge = document.getElementById('viewingCycleBadge');
        var label = document.getElementById('viewingCycleLabel');
        if (!badge || !label) return;

        label.textContent = cycle.name || '';
        badge.classList.remove('d-none', 'historical');

        if (cycle.status !== 'ACTIVE') {
            badge.classList.add('historical');
        }
    }

    // ===== BOTÕES DE AÇÃO =====

    function toggleActionButtons(isActiveCycleSelected) {
        var hasActiveCycle = !!state.currentCycle;
        var startVisitBtn = document.getElementById('startVisitBtn');
        var uploadBtn = document.querySelector('[data-bs-target="#uploadAnalysisModal"]');

        // "Iniciar Visita": visível só se existe ciclo ativo E está selecionado
        if (startVisitBtn) {
            startVisitBtn.classList.toggle('d-none', !(hasActiveCycle && isActiveCycleSelected));
        }

        // "Upload de Análise": desabilitado para ciclos históricos
        if (uploadBtn) {
            uploadBtn.disabled = !isActiveCycleSelected;
            uploadBtn.title = isActiveCycleSelected ? '' : 'Disponível apenas no ciclo ativo';
        }
    }

    // ===== REGISTRO NO NAMESPACE =====

    FD.renderCyclePanel = renderCyclePanel;

})();
```

**Step 2: Manual verify**

Open `field-detail.html` in browser on a talhão with multiple cycles. Confirm:
- Left panel shows cycle list (active on top with green dot + "Ativo" badge)
- Active cycle highlighted by default
- Clicking a historical cycle: highlights it, updates badge, tabs reload with that cycle's data
- "Iniciar Visita" button disappears when historical cycle selected
- Clicking back on active cycle: restores original data + button reappears

Edge cases to check:
- Talhão sem ciclos: panel shows "Nenhum ciclo registrado."
- Talhão com apenas ciclo ativo (sem histórico): panel shows 1 item (active)

**Step 3: Commit**

```bash
git add js/pages/field-detail-cycle-panel.js
git commit -m "feat: add field-detail-cycle-panel module with cycle selection and historical data loading"
```

---

## Task 5: Wire `field-detail-cycle-panel.js` into `field-detail.html`

**Files:**
- Modify: `views/field-detail.html`

**Step 1: Add script tag**

Find the existing page script block (around line 730):
```html
    <script src="../js/pages/field-detail.js"></script>
    <script src="../js/pages/field-detail-visits.js"></script>
    <script src="../js/pages/field-detail-operations.js"></script>
    <script src="../js/pages/field-detail-soil-analysis.js"></script>
```

Add `field-detail-cycle-panel.js` **after** `field-detail.js` (and before the sub-modules):

```html
    <script src="../js/pages/field-detail.js"></script>
    <script src="../js/pages/field-detail-cycle-panel.js"></script>
    <script src="../js/pages/field-detail-visits.js"></script>
    <script src="../js/pages/field-detail-operations.js"></script>
    <script src="../js/pages/field-detail-soil-analysis.js"></script>
```

**Why this order:** `field-detail-cycle-panel.js` reads `window.FieldDetail` (set by `field-detail.js`) and must be loaded before `DOMContentLoaded` fires. It must come before the sub-modules because `renderCyclePanel` is registered on `FD` before they run. All scripts execute synchronously on load, then `DOMContentLoaded` triggers `loadPageData` in `field-detail.js`.

**Step 2: Full end-to-end verify**

Open `field-detail.html` with a talhão that has:
1. An active cycle with at least 1 visit, 1 operation, 1 soil analysis
2. At least 1 completed cycle (historical)

Verify checklist:
- [ ] Page loads: cycle panel shows, active cycle highlighted, badge shows active cycle name
- [ ] Tabs (Visitas, Operações, Análises) show data for active cycle
- [ ] Click historical cycle → panel highlights it, badge updates, tabs reload with historical data
- [ ] "Iniciar Visita" button disappears (hidden for historical cycle)
- [ ] Upload análise button disabled for historical cycle
- [ ] Click active cycle again → data restored, "Iniciar Visita" reappears
- [ ] Mobile (< 768px): layout stacks vertically, panel above tabs
- [ ] Browser console: no JS errors

**Step 3: Commit**

```bash
git add views/field-detail.html
git commit -m "feat: wire field-detail-cycle-panel.js into field-detail.html"
```

---

## Implementation Notes

**`renderSoilAnalyses` does not filter by cycle** — it renders everything in `state.soilAnalysesData`. That's why we replace `state.soilAnalysesData` with cycle-specific data from the API when switching to a historical cycle, and restore from `_cachedSoilData` when switching back to the active cycle.

**`renderVisits` already filters by `state.viewFilter`** — so visits work correctly with just the viewFilter update. We still replace `state.visitsData` with the cycle-specific data to keep memory footprint small and avoid showing stale data if there are > 1000 total visits.

**`loadOperations` re-fetches and filters by `state.viewFilter`** — no changes needed to that module. It naturally handles historical cycles after the backend fix (Operation.cycleId String → Long, already deployed via the backend cycle-history plan).

**`GET /cycles/{id}/operations` not called from the panel** — `loadOperations()` handles it. The `CycleService.getOperations()` method was added for completeness and may be used in future optimisations.
