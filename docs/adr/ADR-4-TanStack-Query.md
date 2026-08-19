# ADR-4 — TanStack Query para estado de servidor

**Data**: 2026-08-12 | **Status**: aceita

## Contexto

O backend não devolve objeto aninhado. Para mostrar "Talhão 12 — Fazenda Boa Vista" a tela precisa
buscar talhões e fazendas separadamente e cruzar no cliente. O `FRONTEND_STANDARDS.md` já
codificou esse padrão:

> Carregar os recursos independentes em paralelo via `Promise.all([...])`. Montar
> "Dicionários / Mapas" (ex: `farmsMap[f.propertyId] = farm`) na View e fazer o join do lado do
> cliente no momento do render.

Isso se repete em praticamente toda tela de listagem. Junto vem, também repetido à mão em cada
uma: flag de loading, tratamento de erro, e recarregar a lista depois de criar ou editar.

## Alternativas consideradas

1. **`useEffect` + `useState` na mão** — zero dependência. Mas replica em toda tela o que o código
   atual já replica, agora com o bônus dos anti-padrões de `useEffect` (cascata, race condition
   entre requisições, refetch em loop) que o playbook da área lista explicitamente.
2. **TanStack Query** — mais uma dependência, e conceitos novos (query key, staleness, invalidação)
   que o Rubatto precisa saber explicar.

## Decisão

TanStack Query como camada de estado de servidor. `useQueries` para as buscas paralelas, `useMemo`
para o join, `invalidateQueries` após mutação.

Estado de UI (aba aberta, modal, filtro digitado) continua em `useState` local. Query é para dado
que vem do servidor, não para tudo.

## Consequências

- Cache, loading, erro e refetch deixam de ser reescritos por tela.
- Depois de criar uma visita, a lista atualiza por invalidação de chave, não por chamada manual de
  recarregamento espalhada nos handlers.
- **Os 4 estados de tela obrigatórios** (carregando, erro, vazio, sucesso) ficam baratos de fazer
  certo — e caros de fazer errado é o que produz tela branca hoje.
- Custo real: o Rubatto precisa entender query key e invalidação para defender. É conceito de uma
  tarde, e aparece em toda tela do sistema, então a repetição ensina.

## Condição de revisão

Nenhuma prevista dentro do TCC. Se o projeto encolhesse para 3 ou 4 telas simples, a dependência
não se pagaria.
