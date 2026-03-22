# Visit Finalize Fix + Read-Only Mode — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix the non-functional "Finalizar" button, block updates on finalized visits (backend + frontend), and show finalized visits in read-only mode with a visual badge.

**Architecture:** Backend adds a guard in UpdateVisitService (throws VISIT_ALREADY_FINALIZED / 409). Frontend fixes the event delegation bug on the finalize button, adds read-only mode in the visit modal for FINALIZED visits, and adds a status badge in the timeline.

**Tech Stack:** Java 21, Spring Boot 3.4.3, Mockito/JUnit 5 (backend tests), Vanilla JS ES5 (frontend)

---

## Task 1: Backend — Block update of finalized visits (TDD)

**Files:**
- Modify: `/home/carlos-garcia/safra-logic-backend/src/test/java/com/safralogic/backend/modules/visit/application/service/UpdateVisitServiceTest.java`
- Modify: `/home/carlos-garcia/safra-logic-backend/src/main/java/com/safralogic/backend/modules/visit/application/service/UpdateVisitService.java`

**Step 1: Write the failing test**

Add this test at the end of `UpdateVisitServiceTest.java` (before the closing `}`):

```java
@Test
void should_throw_VisitBusinessException_when_visit_is_finalized() {
    Visit visit = Visit.builder().id(1L).title("V1").build();
    visit.finish(); // sets status = FINALIZED

    when(findPort.findById(1L)).thenReturn(Optional.of(visit));

    UpdateVisitDomainRequest request = new UpdateVisitDomainRequest(
            1L, "Updated", "diag", "ativ", "prox", null, null);

    assertThrows(VisitBusinessException.class, () -> service.execute(request, USER_ID));
    verify(savePort, never()).save(any());
}
```

Add the missing import at the top of the file:

```java
import com.safralogic.backend.modules.visit.application.exception.VisitBusinessException;
```

**Step 2: Run test to verify it fails**

Run: `cd /home/carlos-garcia/safra-logic-backend && ./mvnw test -pl . -Dtest=UpdateVisitServiceTest#should_throw_VisitBusinessException_when_visit_is_finalized -q`
Expected: FAIL — no exception thrown, `savePort.save` is called

**Step 3: Add guard in UpdateVisitService.execute()**

In `UpdateVisitService.java`, add these lines right after line 38 (after `findById().orElseThrow()`), BEFORE `visit.update()`:

```java
        if (visit.getStatus() == VisitStatus.FINALIZED) {
            throw new VisitBusinessException(VisitErrorCode.VISIT_ALREADY_FINALIZED,
                    "Visita já finalizada não pode ser editada: id=" + request.id());
        }
```

Add the required imports:

```java
import com.safralogic.backend.modules.visit.application.exception.VisitBusinessException;
import com.safralogic.backend.modules.visit.domain.enums.VisitErrorCode;
import com.safralogic.backend.modules.visit.domain.enums.VisitStatus;
```

**Step 4: Run test to verify it passes**

Run: `cd /home/carlos-garcia/safra-logic-backend && ./mvnw test -pl . -Dtest=UpdateVisitServiceTest -q`
Expected: ALL 6 tests PASS (5 existing + 1 new)

**Step 5: Compile full project**

Run: `cd /home/carlos-garcia/safra-logic-backend && ./mvnw compile -q`
Expected: BUILD SUCCESS

**Step 6: Commit**

```bash
cd /home/carlos-garcia/safra-logic-backend
git add src/main/java/com/safralogic/backend/modules/visit/application/service/UpdateVisitService.java \
        src/test/java/com/safralogic/backend/modules/visit/application/service/UpdateVisitServiceTest.java
git commit -m "feat(visit): block update of finalized visits with VISIT_ALREADY_FINALIZED guard"
```

---

## Task 2: Frontend — Fix finalize button event delegation bug

**Files:**
- Modify: `/home/carlos-garcia/safralogic-frontend-main/js/pages/field-detail-visits.js`

**Bug:** The button HTML has `onclick="event.stopPropagation();"` which prevents the event from bubbling to the `document.addEventListener('click', ...)` handler. The finalize click never fires.

**Step 1: Remove onclick from the finalize button HTML**

In `renderVisits()` around line 808, change:

```javascript
// BEFORE (line 808)
html += '<button class="btn btn-sm btn-outline-success rounded-pill" data-finalize-visit="' + v.id + '" title="Finalizar Visita" onclick="event.stopPropagation();">';

// AFTER
html += '<button class="btn btn-sm btn-outline-success rounded-pill" data-finalize-visit="' + v.id + '" title="Finalizar Visita">';
```

**Step 2: Add direct event listeners after timeline render**

In `renderVisits()`, after the existing `.timeline-photo-thumb` listener block (around line 854), add finalize button listeners:

```javascript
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
```

**Step 3: Remove the old document-level finalize handler**

Delete lines 1027-1057 — the entire `// ===== HANDLER: FINALIZAR VISITA =====` block with `document.addEventListener('click', ...)`. This code is now dead since the direct listeners handle everything.

**Step 4: Manual smoke test**

Open the frontend, navigate to a field with an OPEN visit, click "Finalizar" on the timeline. Expected:
1. Confirmation dialog appears ("Deseja encerrar esta visita?")
2. On confirm, visit status changes to FINALIZED
3. The "Finalizar" button disappears from that visit
4. The visit remains in the timeline

**Step 5: Commit**

```bash
cd /home/carlos-garcia/safralogic-frontend-main
git add js/pages/field-detail-visits.js
git commit -m "fix(visit): fix finalize button event delegation — use direct listeners instead of document-level"
```

---

## Task 3: Frontend — Read-only mode for finalized visits + badge

**Files:**
- Modify: `/home/carlos-garcia/safralogic-frontend-main/js/pages/field-detail-visits.js`

**Step 1: Add read-only mode in openVisitDetail()**

In `openVisitDetail(index)`, after all fields are populated (around line 586, before `new bootstrap.Modal(...).show()`), add:

```javascript
        var isFinalized = v.status === 'FINALIZED';
        var submitBtn = document.getElementById('visitModalSubmitText');
        if (submitBtn) submitBtn.parentElement.style.display = isFinalized ? 'none' : 'inline-block';

        if (isFinalized) {
            document.getElementById('visitModalTitle').textContent = 'Ver Visita — ' + normalizeVisitTitle(v.title || '') + ' (Somente Leitura)';
            document.getElementById('newVisitModal').querySelectorAll('input, select, textarea').forEach(function(el) {
                el.disabled = true;
            });
            if (searchInput) searchInput.disabled = true;
            setPhotoUploadReadonly(true);
            var delBtn = document.getElementById('visitDeleteBtn');
            if (delBtn) delBtn.classList.add('d-none');
        }
```

Also update the existing `deleteBtn` handling (line 583-584) to only show for non-finalized visits:

```javascript
// BEFORE (line 583-584)
var deleteBtn = document.getElementById('visitDeleteBtn');
if (deleteBtn) deleteBtn.classList.remove('d-none');

// AFTER
var deleteBtn = document.getElementById('visitDeleteBtn');
if (deleteBtn) {
    if (isFinalized) {
        deleteBtn.classList.add('d-none');
    } else {
        deleteBtn.classList.remove('d-none');
    }
}
```

NOTE: The `isFinalized` variable must be declared BEFORE this code. Move the var declaration to right after `normalizeVisitPhotos(v);`.

**Step 2: Add defensive guard in save handler**

In the `saveVisitBtn.addEventListener('click', ...)` handler (around line 916), add this check before validation:

```javascript
            var currentVisit = state.editingVisitIndex !== null ? state.visitsData[state.editingVisitIndex] : null;
            if (currentVisit && currentVisit.status === 'FINALIZED') {
                NotificationSystem.warning('Esta visita já foi finalizada e não pode ser editada.', 'Somente Leitura');
                return;
            }
```

**Step 3: Add "Finalizada" badge in timeline rendering**

In `renderVisits()`, around line 811 (inside the `d-flex align-items-center gap-2` div), add a badge for finalized visits. Change:

```javascript
// BEFORE (lines 806-812)
html += '<div class="d-flex align-items-center gap-2">';
if (v.status === 'OPEN') {
    html += '<button class="btn btn-sm btn-outline-success rounded-pill" data-finalize-visit="' + v.id + '" title="Finalizar Visita">';
    html += '<i class="fas fa-check me-1"></i>Finalizar</button>';
}
html += '<span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-3 py-1" style="font-size: 0.75rem;">Visita Técnica</span>';
html += '</div>';

// AFTER
html += '<div class="d-flex align-items-center gap-2">';
if (v.status === 'OPEN') {
    html += '<button class="btn btn-sm btn-outline-success rounded-pill" data-finalize-visit="' + v.id + '" title="Finalizar Visita">';
    html += '<i class="fas fa-check me-1"></i>Finalizar</button>';
} else if (v.status === 'FINALIZED') {
    html += '<span class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2 py-1" style="font-size: 0.72rem;"><i class="fas fa-check-circle me-1"></i>Finalizada</span>';
}
html += '<span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-3 py-1" style="font-size: 0.75rem;">Visita Técnica</span>';
html += '</div>';
```

**Step 4: Disable diagnostic chip remove buttons in read-only mode**

In the `renderChips()` function, the `.chip-remove` buttons should be hidden when in read-only mode. The simplest approach: in `openVisitDetail()` after `setDiagnosticsFromData()`, if finalized, hide the chip remove buttons:

```javascript
        if (isFinalized) {
            chipsContainer.querySelectorAll('.chip-remove').forEach(function(el) {
                el.style.display = 'none';
            });
            chipsContainer.querySelectorAll('.chip-level').forEach(function(sel) {
                sel.disabled = true;
            });
        }
```

**Step 5: Manual smoke test**

1. Open a FINALIZED visit from timeline → modal opens in read-only mode
2. All fields disabled, no "Salvar" button, no "Excluir" button
3. Title shows "Somente Leitura"
4. Photo upload area disabled
5. Diagnostic search disabled, chips non-removable
6. Timeline shows green "Finalizada" badge on finalized visits
7. OPEN visits still fully editable

**Step 6: Commit**

```bash
cd /home/carlos-garcia/safralogic-frontend-main
git add js/pages/field-detail-visits.js
git commit -m "feat(visit): read-only mode for finalized visits + status badge in timeline"
```

---

## Summary of Changes

| # | Scope | File | Change |
|---|-------|------|--------|
| 1 | Backend | UpdateVisitService.java | Guard: throw VISIT_ALREADY_FINALIZED (409) |
| 1 | Backend | UpdateVisitServiceTest.java | New test: should_throw when FINALIZED |
| 2 | Frontend | field-detail-visits.js | Fix: direct event listeners on finalize button |
| 3 | Frontend | field-detail-visits.js | Read-only modal + defensive save guard + timeline badge |
