# Fazendas (lista)

Referências do tipo lista: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#lista).
Mesma base de [produtores](produtores.md).

## Fluxo

```mermaid
flowchart LR
  A[Fazendas] -->|Cadastrar fazenda| B[Modal de cadastro]
  B -->|Salvar fazenda| C[Aviso: Fazenda salva] --> A
  A -->|nome da fazenda| E[Ficha da fazenda]
  A -->|Ações: Editar| B
  A -->|Ações: Excluir| F{Excluir fazenda?} -->|Excluir| G[Aviso: Fazenda excluída] --> A
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/fazendas-1366.jpg) | ![](antes/fazendas-390.jpg) |
| Depois | ![](depois/fazendas-1366.jpg) | ![](depois/fazendas-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Cadastrar fazenda" (antes "Nova fazenda") | print |
| Estados com próximo passo | Vazio "Cadastrar a primeira fazenda"; busca e erro da base | `TabelaDados.test.tsx` |
| Confirmação após salvar | "Fazenda salva" e "Fazenda excluída" | `FazendasPage.test.tsx` |
| Palavras do agrônomo | "Sem cidade", "Nenhum" talhão, "Sem talhão" na área, no lugar de "—"; cidade como "Rio Verde, GO" | `FazendasPage.test.tsx` |
| AA | Saiu do `PENDENTES_AA` (avatar colorido e selo de talhões) | `e2e/acessibilidade.spec.ts` |
| UI-02 | Sem falha nas 9 larguras; no celular: fazenda, produtor e cidade | `e2e/responsividade.spec.ts` |

A confirmação de exclusão passou a ser `AlertDialog` (anunciada como alerta, toque fora não fecha),
no app inteiro.

## Revisão de 03/11/2026: situação na lista

A lista entrou numa superfície branca, com a busca e o botão verde de cadastrar na mesma linha, 20 por página. Ganhou a coluna de situação (operações atrasadas, ou a próxima operação nos talhões) e abre com quem tem atraso primeiro. Commit `6e38fcf`.
