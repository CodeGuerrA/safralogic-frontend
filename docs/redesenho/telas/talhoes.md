# Talhões (lista)

Referências do tipo lista: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#lista).
Mesma base de [produtores](produtores.md).

## Fluxo

```mermaid
flowchart LR
  A[Talhões] -->|Cadastrar talhão| B[Modal de cadastro]
  B -->|Salvar talhão| C[Aviso: Talhão salvo] --> A
  A -->|nome do talhão| E[Ficha do talhão]
  A -->|Ações: Editar| B
  A -->|Ações: Excluir| F{Excluir talhão?} -->|Excluir| G[Aviso: Talhão excluído] --> A
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/talhoes-1366.jpg) | ![](antes/talhoes-390.jpg) |
| Depois | ![](depois/talhoes-1366.jpg) | ![](depois/talhoes-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Cadastrar talhão" (antes "Novo talhão") | print |
| Estados com próximo passo | Vazio "Cadastrar o primeiro talhão"; busca e erro da base | `TabelaDados.test.tsx` |
| Confirmação após salvar | "Talhão salvo" e "Talhão excluído" | código; padrão testado em produtores e fazendas |
| Palavras do agrônomo | "7 talhões, 1.088,15 ha no total" (sem o "·"); cultura em texto, sem o selo verde que competia com a ação principal; exclusão diz o que se perde (visitas, operações, análises) | print |
| AA | Sem violação | `e2e/acessibilidade.spec.ts` |
| UI-02 | Sem falha nas 9 larguras (a falha em 1024 era o botão flutuante, resolvida no UI-01); no celular: talhão, fazenda e área | `e2e/responsividade.spec.ts` |

## Revisão de 03/11/2026: situação na lista

A lista entrou numa superfície branca, com a busca e o botão verde de cadastrar na mesma linha, 20 por página. Ganhou a coluna de situação (operações atrasadas, ou a próxima operação nos talhões) e abre com quem tem atraso primeiro. Commit `6e38fcf`.
