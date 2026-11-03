# Configurações (formulário)

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/configuracoes-1366.jpg) | ![](antes/configuracoes-390.jpg) |
| Depois | ![](depois/configuracoes-1366.jpg) | ![](depois/configuracoes-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Ação | Sem botão: cada chave aplica na hora, e a faixa da superfície diz onde valem ("Preferências deste navegador") | print |
| Leitor de tela | A descrição de cada chave está ligada a ela (`aria-describedby`) | código |
| AA e UI-02 | Sem violação; sem falha nas 9 larguras | `e2e/` |

A opção "Ocultar contexto do cabeçalho" saiu no UI-01, junto com o "Módulo N" que ela escondia.

## Revisão de 03/11/2026: superfície

Saiu a frase embaixo do título; as chaves ficam numa superfície com a faixa "Preferências deste navegador". Commit `59f9d7f`.
