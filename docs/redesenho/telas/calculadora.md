# Calculadora agronômica

Tipo: Documento (instrumento: visor, teclas de método e fita de cálculo, desenhado na rodada de agosto e mantido). Referências: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md).

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/calculadora-1366.jpg) | ![](antes/calculadora-390.jpg) |
| Depois | ![](depois/calculadora-1366.jpg) | ![](depois/calculadora-390.jpg) |

## O que mudou

| Critério | Como ficou | Evidência |
|---|---|---|
| AA | A tecla de método selecionada tinha a descrição a 85% de opacidade sobre o verde (4,43:1); agora 100% (5,5:1). Saiu do `PENDENTES_AA`, que ficou vazio | `e2e/acessibilidade.spec.ts` |
| Cabeçalho | Mesmo das outras telas: sem a régua, escala de tipo da identidade, ação na largura toda no celular | print |
| Uma ação principal | "Salvar no histórico", na fita; "Histórico de cálculos" é neutro | print |

O instrumento (visor escuro, fita) não foi redesenhado: já segue a identidade e foi validado na
rodada de agosto. Mexer nele sem pedido seria fora do escopo.

## Revisão de 03/11/2026: antipadrões

Sem frase embaixo do título (só o dado do talhão); exemplo nos campos como "ex.: 2,5", para não parecer valor digitado; laudo e teores numa superfície só; histórico numa superfície com linhas por filete e 20 por página. Commit `419c4f3`.
