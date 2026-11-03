# Documentação e relatórios (lista)

Referências do tipo lista: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#lista).
Mesma base de [produtores](produtores.md).

## Fluxo

```mermaid
flowchart LR
  A[Relatórios] -->|Gerar relatório| B[Modal: fazenda, talhão, safra, tipo, IA]
  B -->|Gerar PDF| C[Aviso: Relatório gerado] --> A
  A -->|nome do relatório| P[Prévia do PDF]
  A -->|Ações: Ver PDF| P
  A -->|Ações: Baixar PDF| D[Arquivo baixado]
  A -->|Ações: Enviar ao produtor| E[Modal: WhatsApp ou e-mail]
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/relatorios-1366.jpg) | ![](antes/relatorios-390.jpg) |
| Depois | ![](depois/relatorios-1366.jpg) | ![](depois/relatorios-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Gerar relatório" abre o formulário no modal padrão. Antes o formulário ficava aberto no topo da página, com o "Gerar PDF" verde disputando a tela com a lista | print, `RelatoriosPage.test.tsx` |
| Estados com próximo passo | Vazio: "Gerar o primeiro relatório"; busca e erro da base | `TabelaDados.test.tsx` |
| Confirmação após salvar | "Relatório gerado", com o tipo | código |
| Palavras do agrônomo | Ações "Ver PDF", "Baixar PDF", "Enviar ao produtor" no menu da linha, com o relatório no nome acessível ("Ações de Relatório de Visita Técnica de 29/09/2026"). Antes eram três ícones com rótulos "Visualizar", "Baixar" e "Enviar", iguais em todas as linhas | `RelatoriosPage.test.tsx` |
| Busca | Acha por relatório, talhão e safra ("2025/26") | `RelatoriosPage.test.tsx` |
| AA e UI-02 | Sem violação; sem falha nas 9 larguras | `e2e/` |

O formulário de gerar relatório virou modal padrão (UI-03): tela cheia no celular e pergunta antes
de descartar.

## Revisão de 03/11/2026: superfície

A lista entrou numa superfície branca, com a busca e o botão verde "Gerar relatório" na mesma linha (também no estado vazio, no lugar de "Gerar o primeiro relatório"), 20 por página e do mais recente ao mais antigo. A paginação é no cliente; no servidor fica para quando o backend entrar. Commit `564a7a9`.
