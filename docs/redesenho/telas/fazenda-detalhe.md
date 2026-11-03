# Ficha da fazenda

> Revisada em 03/11/2026 (commit `83e3aa9`): a ficha passou a ter resumo, abas e a tabela de
> talhões para fazendas com muitos talhões. O registro do UI-04 abaixo fica como histórico; o que
> vale hoje está em [Revisão de 03/11/2026](#revisão-de-03112026-muitos-talhões).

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

## Revisão de 03/11/2026: muitos talhões

Pedido do Carlos: com vários talhões na mesma fazenda, a lista de nomes não dizia o que precisava de
ação, e havia botões espalhados (Editar, Cadastrar talhão, Mais ações, Marcar localização).

| O que mudou | Como ficou | Evidência |
|---|---|---|
| Topo | Só o menu ••• (Editar fazenda, Excluir fazenda) | `CabecalhoDetalhe` (`rotuloEditarNoMenu`) |
| Resumo | Área total; "Precisa de atenção" com as operações atrasadas e os talhões; operações dos próximos 7 dias | `FazendaDetalhePage.test.tsx` |
| Aba Talhões | Nome e cultura, área, próxima operação ("Atrasada, era…"), feitas de total e atrasadas; atrasados no topo, busca por talhão ou cultura, 20 por página, "Cadastrar talhão" na linha da busca | `TalhoesDaFazenda.tsx` |
| Aba Localização | Mapa mais alto, com "Editar localização" na própria aba | `e2e/avisos.spec.ts` |
| Dados da fazenda | Saiu: produtor, cidade, talhões e área já estão na trilha, no subtítulo e no resumo | print |
| Regra única | Próxima operação, atraso e semana em `features/operacoes/situacao.ts`, lida pelo resumo do talhão e pela fazenda | `situacao.test.ts` |
| Referências | AgriWebb, Farmbox, Cropwise, Aegro, FarmQA, John Deere, Linear | entrega de 03/11/2026 |
