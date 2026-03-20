# Design: Integração Backend — Módulos Cycle e Visit

**Data:** 2026-03-20
**Escopo:** Conectar o frontend (Vanilla JS) ao backend (Spring Boot 8082) para os módulos Cycle e Visit, alinhando request/response/DTOs.

---

## Decisões Tomadas

| Questão | Decisão |
|---|---|
| Fotos | Abordagem A — upload MinIO via `POST /visits/{id}/photos` (multipart) após criar visita |
| Criação de safra | UI vira apenas confirmação — frontend envia body vazio, backend auto-gera nome/data |
| horaFim | Botão "Finalizar Visita" chama `PUT /visits/{id}/finalize` (hora capturada pelo servidor) |
| Diagnósticos na resposta | Backend enriquece `DiagnosticoItemResponse` com `nome` e `tipo` do AgriLibrary |
| GET/DELETE cycle por ID | Removidos — redundantes (estado já em memória via getByField) |

---

## Mudanças no Backend

### 1. DiagnosticoItemResponse — enriquecimento
Adicionar `nome` (String) e `tipo` (String) ao record, populados via join/lookup no AgriLibrary ao mapear a resposta da visita.

```java
// ANTES
record DiagnosticoItemResponse(Long agrilibraryId, SeverityLevel nivel) {}

// DEPOIS
record DiagnosticoItemResponse(Long agrilibraryId, SeverityLevel nivel, String nome, String tipo) {}
```

O mapper `VisitApiMapper` precisa receber o `AgriLibraryFacade` (ou repositório) para resolver `nome` e `tipo` por `agrilibraryId`.

---

## Mudanças no Frontend

### 2. CycleService — simplificação

```
- Remover: getById(), delete()  (dead code)
- Atualizar: startCycle(fieldId) → body vazio {}
- Manter: getByField(), getActiveCycle(), getHistory(), endCycle()
- Status check: já usa 'ACTIVE'/'COMPLETED' uppercase ✓
```

### 3. VisitService — mapeamento completo

**mapToBackend(data):**
```
diagnosticos: data.diagnosticos.map(d => ({
    agrilibraryId: d.id,
    nivel: d.nivel.toUpperCase()
}))
// Remove: fotos, horaInicio, horaFim, cycleId
```

**mapFromBackend(visit):**
```
horaInicio: strip seconds (HH:MM:SS → HH:MM)
horaFim:    strip seconds se presente
diagnosticos: { id: agrilibraryId, nome, tipo: lowercase(tipo), nivel }
fotos: array de URLs MinIO
```

**Novos métodos:**
```
finalize(visitId) → PUT /visits/{id}/finalize  (body vazio)
uploadPhoto(visitId, file) → POST /visits/{id}/photos  (multipart/form-data)
getByField(fieldId) → GET /fields/{fieldId}/visits?size=1000
```

### 4. field-detail.js — modal de nova safra

```
- Substituir form (nome/cultura/data) por mensagem de confirmação:
  "Iniciar nova safra de [field.crop]?"
- Botão confirmar → CycleService.startCycle(fieldId)
- Nenhum body enviado
```

### 5. field-detail-visits.js — fluxo de criação com fotos

```
Fluxo atual (mock):  create(data com fotos) → done
Fluxo novo (real):
  1. VisitService.create(fieldId, dataSeмFotos)         → POST /fields/{id}/visits
  2. Para cada foto: VisitService.uploadPhoto(id, file)  → POST /visits/{id}/photos
  3. VisitService.finalize(id)                           → PUT /visits/{id}/finalize
     (só se agrônomo clicar "Finalizar" — não automático)
```

**Botão "Finalizar Visita"** (novo na UI):
- Visível apenas em visitas com `status === 'OPEN'`
- Ao clicar: chama `finalize(visitId)` e atualiza estado local

---

## Contrato Request/Response

### Cycle

| Endpoint | Request | Response |
|---|---|---|
| POST /fields/{id}/cycles | `{}` | CycleResponse com status ACTIVE |
| PUT /cycles/{id}/finalize | `{}` | CycleResponse com status COMPLETED |
| GET /fields/{id}/cycles | — | `List<CycleResponse>` |

**CycleResponse:**
```json
{ "id": 1, "fieldId": 5, "name": "Safra Soja 2025/26", "culture": "Soja",
  "startDate": "2025-10-01", "endDate": null, "status": "ACTIVE",
  "createdAt": "...", "updatedAt": "..." }
```

### Visit

| Endpoint | Request | Response |
|---|---|---|
| POST /fields/{id}/visits | CreateVisitRequest | VisitResponse |
| GET /fields/{id}/visits?size=1000 | — | Page<VisitResponse> |
| PUT /visits/{id} | UpdateVisitRequest | VisitResponse |
| PUT /visits/{id}/finalize | `{}` | VisitResponse |
| DELETE /visits/{id} | — | 204 |
| POST /visits/{id}/photos | multipart file | VisitResponse |

**CreateVisitRequest:**
```json
{ "title": "...", "date": "2026-03-20", "diagnostico": "...",
  "atividades": "...", "proximasEtapas": "...",
  "diagnosticos": [{ "agrilibraryId": 42, "nivel": "SEVERO" }] }
```

**DiagnosticoItemResponse (enriquecido):**
```json
{ "agrilibraryId": 42, "nivel": "SEVERO", "nome": "Lagarta-do-Cartucho", "tipo": "PEST" }
```

---

## Mapeamento de Diagnósticos

```
CatalogService (frontend): { id: 42, nome: "Lagarta", tipo: "praga" }

AO ENVIAR:
  frontend input → { id: 42, nivel: "Leve" }
  backend request → { agrilibraryId: 42, nivel: "LEVE" }

AO RECEBER:
  backend response → { agrilibraryId: 42, nivel: "SEVERO", nome: "Lagarta", tipo: "PEST" }
  frontend display → { id: 42, nome: "Lagarta", tipo: "praga", nivel: "SEVERO" }
```

---

## Arquivos Afetados

**Backend:**
- `modules/visit/api/dto/response/DiagnosticoItemResponse.java`
- `modules/visit/api/mapper/VisitApiMapper.java`
- `modules/visit/application/service/` (serviços que criam VisitResponse)

**Frontend:**
- `js/services/modules/cycle-service.js`
- `js/services/modules/visit-service.js`
- `js/pages/field-detail.js`
- `js/pages/field-detail-visits.js`
