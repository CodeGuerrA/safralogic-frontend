# Histórico de cálculos

Tipo: Lista. Referências: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md).

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/historico-calculos-1366.jpg) | ![](antes/historico-calculos-390.jpg) |
| Depois | ![](depois/historico-calculos-1366.jpg) | ![](depois/historico-calculos-390.jpg) |

## O que mudou

| Critério | Como ficou | Evidência |
|---|---|---|
| UI-02 | Saiu do `PENDENTES` (320): o botão do cabeçalho agora ocupa a largura toda no celular em vez de empurrar o conteúdo | `e2e/responsividade.spec.ts` |
| Estado vazio | `Aviso` com ícone e o que fazer ("use Salvar no histórico"); o próximo passo é a ação do cabeçalho, "Abrir a calculadora" | print |

## Revisão de 03/11/2026: antipadrões

Sem frase embaixo do título (só o dado do talhão); exemplo nos campos como "ex.: 2,5", para não parecer valor digitado; laudo e teores numa superfície só; histórico numa superfície com linhas por filete e 20 por página. Commit `419c4f3`.
