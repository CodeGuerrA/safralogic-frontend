# Photo Soft-Delete (Undo Removal) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ao clicar X numa foto, ela fica marcada visualmente como "será removida" com opção de restaurar — sem deletar de verdade até Salvar.

**Architecture:** Flag `markedForRemoval` no objeto de foto em `draftVisitPhotos`. Renderização dual no grid. Filtro aplicado no save/upload. Zero mudanças no backend.

**Tech Stack:** Vanilla JS, CSS custom classes, Bootstrap icons (FontAwesome)

---

### Task 1: CSS — Estilos do card marcado para remoção

**Files:**
- Modify: `css/field-detail.css` (após `.visit-photo-remove`, linha ~352)

**Step 1: Adicionar os estilos**

Adicionar após o bloco `.visit-photo-remove { ... }`:

```css
/* ── Soft-delete: card marcado para remoção ── */
.visit-photo-card--removing .visit-photo-image {
    opacity: 0.35;
    filter: grayscale(60%);
    cursor: default;
}

.visit-photo-remove-overlay {
    position: absolute;
    inset: 0 0 auto 0;
    height: 94px;
    background: rgba(220, 38, 38, 0.45);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    color: #fff;
    font-size: 0.7rem;
    font-weight: 600;
    pointer-events: none;
}

.visit-photo-remove-overlay i {
    font-size: 1.1rem;
}

.visit-photo-restore {
    position: absolute;
    top: 0.35rem;
    right: 0.35rem;
    width: 24px;
    height: 24px;
    border: none;
    border-radius: 999px;
    background: rgba(22, 163, 74, 0.9);
    color: #fff;
    font-size: 0.72rem;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    z-index: 2;
}

.visit-photo-card--removing .visit-photo-caption {
    background: #fff5f5;
    color: #dc2626;
    font-style: italic;
}
```

**Step 2: Verificar visualmente**

Abrir o browser no modal de edição de visita com fotos. Verificação real só após Task 2.

**Step 3: Commit**

```bash
git add css/field-detail.css
git commit -m "feat(visit): add CSS styles for photo soft-delete card state"
```

---

### Task 2: clonePhotos — Preservar flag markedForRemoval

**Files:**
- Modify: `js/pages/field-detail-visits.js` (função `clonePhotos`, linha ~123)

**Step 1: Adicionar markedForRemoval ao clone**

A função `clonePhotos` cria objetos com campos explícitos — precisa incluir a flag:

```js
function clonePhotos(photos) {
    var safe = Array.isArray(photos) ? photos : [];
    return safe.map(function(photo) {
        return {
            id: photo.id || generatePhotoId(),
            fileName: photo.fileName || 'foto.jpg',
            // ... campos existentes sem mudança ...
            markedForRemoval: photo.markedForRemoval || false
        };
    });
}
```

Localizar a função clonePhotos (~linha 123) e adicionar `markedForRemoval: photo.markedForRemoval || false` ao objeto retornado, junto com os outros campos.

**Step 2: Commit (junto com Task 3)**

Commit será feito junto com Task 3.

---

### Task 3: renderPhotoPreviewGrid — HTML dual + event listener restore

**Files:**
- Modify: `js/pages/field-detail-visits.js` (função `renderPhotoPreviewGrid`, linhas 178–225)

**Step 1: Substituir o bloco de geração de HTML**

Substituir o `photos.forEach` (linhas 187–200) por:

```js
var html = '';
photos.forEach(function(photo, idx) {
    var meta = formatDateTime(photo.createdAt) + ' • ' + escapeHtml(photo.fieldName || getFieldLabel());
    var isRemoving = photo.markedForRemoval;
    var cardClass = 'visit-photo-card' + (isRemoving ? ' visit-photo-card--removing' : '');

    html += '<div class="' + cardClass + '" data-photo-index="' + idx + '">';

    if (isRemoving) {
        // Imagem sem lightbox + overlay vermelho
        html += '<img class="visit-photo-image" src="' + escapeAttr(photo.dataUrl) + '" alt="Foto marcada para remoção ' + (idx + 1) + '">';
        html += '<div class="visit-photo-remove-overlay"><i class="fas fa-trash"></i><span>Será removida</span></div>';
        if (!readonly) {
            html += '<button type="button" class="visit-photo-restore" data-restore-photo="' + idx + '" aria-label="Restaurar foto">';
            html += '<i class="fas fa-undo"></i></button>';
        }
        html += '<div class="visit-photo-caption">Será removida ao salvar</div>';
    } else {
        // Card normal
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
```

**Step 2: Adicionar event listener para data-restore-photo**

Após o bloco `querySelectorAll('[data-remove-photo]')` (após linha 224), adicionar:

```js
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
```

**Step 3: Commit (Tasks 2+3 juntos)**

```bash
git add js/pages/field-detail-visits.js
git commit -m "feat(visit): render soft-delete state in photo grid with restore button"
```

---

### Task 4: Handler do X — splice → flag + corrigir contagem de slots

**Files:**
- Modify: `js/pages/field-detail-visits.js` (linhas ~219–222 e ~271)

**Step 1: Substituir splice por flag**

Localizar dentro de `querySelectorAll('[data-remove-photo]')`:

```js
// ANTES
draftVisitPhotos.splice(photoIndex, 1);
renderPhotoPreviewGrid(false);
NotificationSystem.info('Foto removida da visita.', 'Foto Removida');

// DEPOIS
draftVisitPhotos[photoIndex].markedForRemoval = true;
renderPhotoPreviewGrid(false);
```

**Step 2: Corrigir contagem de slots disponíveis**

Em `handlePhotoFiles` (~linha 271):

```js
// ANTES
var slotsLeft = MAX_VISIT_PHOTOS - draftVisitPhotos.length;

// DEPOIS
var activeCount = draftVisitPhotos.filter(function(p) { return !p.markedForRemoval; }).length;
var slotsLeft = MAX_VISIT_PHOTOS - activeCount;
```

**Step 3: Commit**

```bash
git add js/pages/field-detail-visits.js
git commit -m "feat(visit): mark photo for removal instead of splicing + fix slot count"
```

---

### Task 5: Save — filtrar markedForRemoval no upload de rawFile

**Files:**
- Modify: `js/pages/field-detail-visits.js` (loop upload, linha ~925)

**Step 1: Pular fotos novas marcadas no upload**

```js
// ANTES
if (draftVisitPhotos[i].rawFile) {

// DEPOIS
if (draftVisitPhotos[i].rawFile && !draftVisitPhotos[i].markedForRemoval) {
```

**Step 2: Commit**

```bash
git add js/pages/field-detail-visits.js
git commit -m "feat(visit): skip upload of new photos marked for removal"
```

---

### Task 6: visit-service.js — filtrar markedForRemoval nas keys enviadas

**Files:**
- Modify: `js/services/modules/visit-service.js` (função `extractRemainingFotoKeys`)

**Step 1: Adicionar filtro**

```js
// ANTES
function extractRemainingFotoKeys(fotos) {
    if (!Array.isArray(fotos)) return [];
    return fotos
        .filter(function(p) { return !p.rawFile; })
        .map(function(p) { return p.id; });
}

// DEPOIS
function extractRemainingFotoKeys(fotos) {
    if (!Array.isArray(fotos)) return [];
    return fotos
        .filter(function(p) { return !p.rawFile && !p.markedForRemoval; })
        .map(function(p) { return p.id; });
}
```

**Step 2: Commit**

```bash
git add js/services/modules/visit-service.js
git commit -m "feat(visit): exclude markedForRemoval photos from update payload"
```

---

### Task 7: Verificação manual

**Checklist:**

1. **Remoção e restauração**: Abrir modal de edição com 2+ fotos → clicar X → foto fica com overlay vermelho + botão ↩ → clicar ↩ → foto volta ao normal
2. **Remoção confirmada**: Clicar X → Salvar → reabrir visita → foto sumiu (MinIO log: "Foto removida do MinIO")
3. **Foto nova descartada**: Adicionar nova foto → clicar X antes de salvar → Salvar → foto não foi uploadada
4. **Fechar sem salvar**: Marcar foto para remoção → fechar modal → reabrir → flags limpas
5. **Limite de slots**: Com MAX fotos ativas → tentar adicionar → mensagem de limite (contagem exclui marcadas)
