# Biblioteca agrícola (lista)

Referências do tipo lista: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#lista).
Mesma base de [produtores](produtores.md).

## Fluxo

```mermaid
flowchart LR
  A[Biblioteca agrícola] -->|Cadastrar item| B[Modal de cadastro]
  B -->|Salvar item| C[Aviso: Item salvo] --> A
  A -->|Ações: Editar| B
  A -->|Ações: Excluir| F{Excluir item da biblioteca?} -->|Excluir| G[Aviso: Item excluído] --> A
  A -.->|o item aparece como opção| V[Diagnóstico na visita técnica]
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/biblioteca-1366.jpg) | ![](antes/biblioteca-390.jpg) |
| Depois | ![](depois/biblioteca-1366.jpg) | ![](depois/biblioteca-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Cadastrar item" (antes "Novo item") | print |
| Estados com próximo passo | Vazio "Cadastrar o primeiro item"; busca e erro da base | `TabelaDados.test.tsx` |
| Confirmação após salvar | "Item salvo" e "Item excluído" | código; padrão testado em produtores e fazendas |
| Palavras do agrônomo | A busca acha pelo tipo em português ("doença"); antes comparava com "DISEASE" | `BibliotecaAgricolaPage.test.tsx` |
| Cor com função | Tipo em selo neutro; antes praga era vermelho (cor de erro) e deficiência verde (cor da ação) | `BibliotecaAgricolaPage.test.tsx` |
| AA e UI-02 | Sem violação; sem falha nas 9 larguras (as de 320 a 1366 eram o botão flutuante) | `e2e/` |

## Revisão de 03/11/2026: superfície

A lista entrou numa superfície branca, com a busca e o botão verde de cadastrar na mesma linha (também no estado vazio), 20 por página. Commit `9a9ebd8`.
