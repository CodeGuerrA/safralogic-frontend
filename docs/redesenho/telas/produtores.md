# Produtores (lista)

Referências do tipo lista: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#lista)
(CEPEA, painéis do MAPA, gov.br serviços, GitHub issues, Companies House). Padrão aprovado:
página "Lista" do protótipo.

## Fluxo

```mermaid
flowchart LR
  A[Produtores] -->|Cadastrar produtor| B[Modal de cadastro]
  B -->|Salvar produtor| C[Aviso: Produtor salvo] --> A
  B -->|Esc / Cancelar com algo digitado| D{Descartar o cadastro?}
  A -->|nome do produtor| E[Ficha do produtor]
  A -->|Ações: Editar| B
  A -->|Ações: Excluir| F{Excluir produtor?} -->|Excluir| G[Aviso: Produtor excluído] --> A
  A -->|busca sem resultado| H[Limpar busca]
  A -->|erro| I[Tentar de novo]
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/produtores-1366.jpg) | ![](antes/produtores-390.jpg) |
| Depois | ![](depois/produtores-1366.jpg) | ![](depois/produtores-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Cadastrar produtor" (antes "Novo produtor"); o resto é neutro | print |
| Vazio, carregando e erro com próximo passo | "Cadastrar o primeiro produtor", "Limpar busca", "Tentar de novo" | `TabelaDados.test.tsx`, `ProdutoresPage.test.tsx` |
| Confirmação após salvar | "Produtor salvo" e "Produtor excluído", com o nome | `ProdutoresPage.test.tsx` |
| Palavras do agrônomo | "Fazendas: Nenhuma" no lugar de um selo "0"; "Sem e-mail" no lugar de "—" | print |
| AA | Saiu do `PENDENTES_AA` (o avatar colorido reprovava) | `e2e/acessibilidade.spec.ts` |
| UI-02 | Sem falha nas 9 larguras; no celular a tabela vira lista (antes rolava de lado e o telefone quebrava em 3 linhas) | `e2e/responsividade.spec.ts` |
| Teclado | O nome é link para a ficha | `TabelaDados.test.tsx` |

## Revisão de 03/11/2026: situação na lista

A lista entrou numa superfície branca, com a busca e o botão verde de cadastrar na mesma linha, 20 por página. Ganhou a coluna de situação (operações atrasadas, ou a próxima operação nos talhões) e abre com quem tem atraso primeiro. Commit `6e38fcf`.
