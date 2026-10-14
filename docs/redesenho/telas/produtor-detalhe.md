# Ficha do produtor

Referência: página "Ficha" do protótipo aprovado e o
[quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#ficha).

## Fluxo

```mermaid
flowchart LR
  A[Ficha do produtor] -->|Cadastrar fazenda| B[Modal de cadastro] -->|Salvar| C[Aviso de confirmação] --> A
  A -->|Editar| E[Modal de edição] --> C
  A -->|item da lista| F[Ficha do item]
  A -->|Mais ações: Excluir produtor| G{Confirmar exclusão} --> H[Aviso e volta à lista]
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/produtor-detalhe-1366.jpg) | ![](antes/produtor-detalhe-390.jpg) |
| Depois | ![](depois/produtor-detalhe-1366.jpg) | ![](depois/produtor-detalhe-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Cadastrar fazenda" verde; Editar neutro; "Excluir produtor" em "Mais ações" (antes era um botão vermelho ao lado do Editar) | `ProdutorDetalhePage.test.tsx` |
| Seções | Fazendas (lista de links), Contato, cada uma com título e contagem | print |
| Estados com próximo passo | Lista vazia com "Cadastrar o primeiro…"; "não encontrado" com "Voltar"; erro da base | testes de página |
| Confirmação após salvar | Aviso ao salvar, excluir e cadastrar o item filho | código |
| Palavras do agrônomo | "Sem e-mail", "Sem cidade", "Nenhum talhão" no lugar de "—"; título único (o "h1" duplo saiu) | testes de página |
| AA e UI-02 | Sem violação; sem falha nas 9 larguras | `e2e/` |
