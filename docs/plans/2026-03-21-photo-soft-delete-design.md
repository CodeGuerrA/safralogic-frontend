# Photo Soft-Delete (Undo Removal) — Design

**Data:** 2026-03-21
**Escopo:** Frontend only (zero impacto no backend)

---

## Problema

Ao clicar no X de uma foto no modal de edição de visita, a foto era imediatamente removida de `draftVisitPhotos` sem possibilidade de desfazer.

## Solução: Soft-Delete com Flag `markedForRemoval`

Em vez de remover o objeto do array, o X marca a foto com `markedForRemoval: true`. A foto permanece visível no grid com visual distinto (overlay vermelho + botão restaurar). Ao Salvar, apenas as fotos sem a flag são enviadas ao backend.

---

## Modelo de Dados

```js
// Foto normal
{ id, dataUrl, fileName, mimeType, sizeBytes, createdAt, fieldName }

// Foto marcada para remoção
{ id, dataUrl, fileName, mimeType, sizeBytes, createdAt, fieldName, markedForRemoval: true }

// Foto nova ainda não salva
{ id, dataUrl, fileName, ..., rawFile: File }

// Foto nova marcada (não será nem uploadada)
{ id, dataUrl, ..., rawFile: File, markedForRemoval: true }
```

---

## Fluxo

```
Abrir modal de edição
  → draftVisitPhotos = clonePhotos(v.fotos)   [sem flags]

Clicar X numa foto
  → draftVisitPhotos[i].markedForRemoval = true
  → renderPhotoPreviewGrid()                  [card muda visual]

Clicar ↩ Restaurar
  → draftVisitPhotos[i].markedForRemoval = false
  → renderPhotoPreviewGrid()                  [card volta ao normal]

Fechar modal sem salvar
  → resetVisitForm() já zera draftVisitPhotos  [flags descartadas]

Salvar
  → loop upload: pula rawFile com markedForRemoval
  → fotos enviadas: só keys sem markedForRemoval e sem rawFile
  → backend: diff → deleta do MinIO só as removidas
```

---

## Componentes Afetados

| Arquivo | Mudança |
|---------|---------|
| `css/field-detail.css` | Adicionar `.visit-photo-card--removing`, overlay e `.visit-photo-restore` |
| `js/pages/field-detail-visits.js` | (1) handler X vira flag; (2) renderPhotoPreviewGrid HTML dual; (3) event listener restore; (4) filtro upload; (5) contagem MAX slots |
| `js/services/modules/visit-service.js` | `extractRemainingFotoKeys` filtra `markedForRemoval` |

---

## Visual

```
Card normal:          Card marcado:
┌─────────────┐       ┌─────────────┐
│  [img]    ✕ │       │ [img-gray]  │
│             │       │ ████████████│  ← overlay vermelho 40%
│             │       │  🗑 Será    │
│             │       │   removida  │
├─────────────┤       │          ↩ │  ← botão restaurar (canto dir sup)
│ nome.jpg    │       ├─────────────┤
└─────────────┘       │ nome.jpg    │
                      └─────────────┘
```

---

## Edge Cases

| Caso | Comportamento |
|------|---------------|
| Foto nova (rawFile) marcada | Não é uploadada, não enviada como key |
| Todas marcadas | Backend recebe fotos=[], deleta tudo do MinIO |
| Fechar modal | Flags descartadas (reset natural do draftVisitPhotos) |
| Lightbox em foto marcada | Desabilitado (sem data-open-lightbox) |
| Contagem MAX_VISIT_PHOTOS | Conta só fotos ativas (sem markedForRemoval) |

---

## Não está no escopo

- Nenhuma mudança no backend
- Sem animações de transição (YAGNI)
- Sem "restaurar tudo" global
