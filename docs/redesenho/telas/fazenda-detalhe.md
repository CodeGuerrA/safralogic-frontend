# Ficha da fazenda

Referência: página "Ficha" do protótipo aprovado e o
[quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#ficha).

## Fluxo

```mermaid
flowchart LR
  A[Ficha da fazenda] -->|Cadastrar talhão| B[Modal de cadastro] -->|Salvar| C[Aviso de confirmação] --> A
  A -->|Editar| E[Modal de edição] --> C
  A -->|item da lista| F[Ficha do item]
  A -->|Mais ações: Excluir fazenda| G{Confirmar exclusão} --> H[Aviso e volta à lista]
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/fazenda-detalhe-1366.jpg) | ![](antes/fazenda-detalhe-390.jpg) |
| Depois | ![](depois/fazenda-detalhe-1366.jpg) | ![](depois/fazenda-detalhe-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Cadastrar talhão" verde; Editar neutro; "Excluir fazenda" em "Mais ações" (antes era um botão vermelho ao lado do Editar) | `FazendaDetalhePage.test.tsx` |
| Seções | Talhões (lista de links), Localização, Dados da fazenda, cada uma com título e contagem | print |
| Estados com próximo passo | Lista vazia com "Cadastrar o primeiro…"; "não encontrado" com "Voltar"; erro da base | testes de página |
| Confirmação após salvar | Aviso ao salvar, excluir e cadastrar o item filho | código |
| Palavras do agrônomo | "Sem e-mail", "Sem cidade", "Nenhum talhão" no lugar de "—"; título único (o "h1" duplo saiu) | testes de página |
| AA e UI-02 | Sem violação; sem falha nas 9 larguras | `e2e/` |
