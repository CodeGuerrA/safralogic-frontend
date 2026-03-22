# Cycle History Frontend Design

**Date:** 2026-03-22
**Feature:** Visualização de histórico de ciclos na página field-detail

---

## Goal

Permitir que o usuário visualize as visitas técnicas, operações e análises de solo de qualquer ciclo encerrado diretamente na página `field-detail`, sem sair da página.

---

## Layout

A `field-detail.html` passa a ter duas colunas abaixo do header:

```
┌─────────────────────────────────────────────────────────┐
│  Header do talhão (campo, área, cultura, botões)        │
├──────────────┬──────────────────────────────────────────┤
│ CICLOS       │  [badge] Visualizando: Soja 2024/25      │
│              │                                          │
│ ● Soja 25/26 │  [ Visitas ] [ Operações ] [ Análises ]  │
│   (ativo)    │                                          │
│              │  ...conteúdo das abas...                 │
│ ○ Soja 24/25 │                                          │
│ ○ Soja 23/24 │                                          │
└──────────────┴──────────────────────────────────────────┘
```

- **Coluna esquerda (~220px):** lista de ciclos. Ciclo ativo no topo com ícone verde e label "Ativo". Ciclos encerrados com nome e datas.
- **Coluna direita:** badge acima das abas indicando o ciclo sendo visualizado + as 3 abas existentes sem mudança estrutural.
- Ciclo ativo selecionado por padrão ao carregar a página.

---

## Data Flow

### Ao carregar a página
1. `field-detail.js` já busca `CycleService.getByField(fieldId)` — sem mudança
2. Renderiza a coluna de ciclos via `field-detail-cycle-panel.js`
3. Seleciona automaticamente o ciclo ativo (comportamento atual mantido)

### Ao clicar num ciclo
1. Destaca o ciclo selecionado na coluna
2. Atualiza o badge nas abas com o nome do ciclo
3. Faz 3 chamadas paralelas:
   - `GET /cycles/{cycleId}/visits`
   - `GET /cycles/{cycleId}/operations`
   - `GET /cycles/{cycleId}/soil-analyses`
4. Chama callbacks existentes: `renderVisits()`, `loadOperations()`, `renderSoilAnalyses()`
5. Botões de ação (Iniciar Visita, etc.) ficam desabilitados ao visualizar ciclo histórico

---

## State Changes

Adicionado ao `window.FieldDetail.state`:
```javascript
state.selectedCycleId    // ID do ciclo sendo visualizado
state.selectedCycleName  // nome para o badge
```

---

## New API Methods (cycle-service.js)

```javascript
getVisits(cycleId)        // GET /cycles/{cycleId}/visits
getOperations(cycleId)    // GET /cycles/{cycleId}/operations
getSoilAnalyses(cycleId)  // GET /cycles/{cycleId}/soil-analyses
getCycleById(cycleId)     // GET /cycles/{cycleId}
```

---

## Files

### Modified
- `views/field-detail.html` — coluna de ciclos + badge acima das abas
- `js/pages/field-detail.js` — estado `selectedCycleId`, lógica de seleção, carregamento paralelo
- `js/services/modules/cycle-service.js` — 4 novos métodos

### Created
- `js/pages/field-detail-cycle-panel.js` — submodule da coluna de ciclos (padrão dos outros submodules)

### Unchanged
- `field-detail-visits.js`, `field-detail-operations.js`, `field-detail-soil-analysis.js`
