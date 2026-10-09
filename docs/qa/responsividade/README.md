# UI-02 · Responsividade

Suíte Playwright que abre as 18 telas de `src/pages` em 9 larguras, no modo demo (sem backend),
e verifica:

- **rolagem horizontal** da página ou da área de conteúdo;
- controle (link, botão, campo) **fora da tela** ou **cortado** pelo contêiner;
- controles **sobrepostos** (botão dentro de campo, como "mostrar senha", é de propósito e não conta);
- elemento **fixo cobrindo controle mesmo no fim da rolagem** (no meio da rolagem é normal);
- **AA** com axe (WCAG 2.1 A/AA, só impacto serious/critical), em 390 e 1366.

Tabela com rolagem interna aparece no relatório como aviso, não como falha.

## Como rodar

```bash
export PATH="$HOME/.nvm/versions/node/v22.22.2/bin:$PATH"
npm run test:e2e
```

Para regerar um relatório com prints:

```bash
RELATORIO_DIR=docs/qa/responsividade/depois npm run test:e2e
```

O Playwright está fixado em 1.60.0 (Chromium 1223). Na primeira vez numa máquina nova:
`npx playwright install chromium`.

## Onde mexer

- `e2e/telas.ts`: larguras, telas e falhas conhecidas (`PENDENTES`, `PENDENTES_AA`).
- `e2e/inspecao.ts`: as checagens.
- `e2e/relatorio.ts`: o gerador do relatório.

## As 9 larguras e as 18 telas (decididas em 06/10/2026)

O Carlos não tinha uma lista fechada; a escolha veio de pesquisa:

| Largura | Por quê |
|---|---|
| 320 | WCAG 2.1, critério 1.4.10 (Reflow, AA): o conteúdo tem que funcionar nessa largura |
| 360, 390, 414 | Celulares mais usados no Brasil ([StatCounter, set/2026](https://gs.statcounter.com/screen-resolution-stats/mobile/brazil)); 384 e 412 ficam entre eles |
| 800 | Tablet em pé mais usado no Brasil, 800×1280 ([StatCounter](https://gs.statcounter.com/screen-resolution-stats/tablet/brazil)) |
| 1024 | Onde a barra lateral aparece (breakpoint `lg`), a borda que mais falha |
| 1280 | Tablet deitado mais usado (1280×800) e breakpoint `xl` |
| 1366, 1920 | Notebook e monitor mais usados no Brasil, 13% e 34% ([StatCounter](https://gs.statcounter.com/screen-resolution-stats/desktop/brazil)) |

As **18 telas** são as 18 páginas de `src/pages` (uma por rota em `App.tsx`).

## Relatório "antes" (06/10/2026, larguras finais)

[antes/README.md](antes/README.md). Regerado com as larguras finais **antes de qualquer correção de
tela**: a branch ainda não mexeu em nenhuma página real. A primeira versão (05/10, larguras
provisórias, 30 falhas) está no histórico do git. Duas execuções seguidas deram resultado idêntico.

**Responsividade: 27 combinações tela × largura falham, por 3 causas.**

| Causa | Telas e larguras | Correção prevista |
|---|---|---|
| Botão do assistente (fixo, canto inferior direito) cobre o último controle da página, mesmo no fim da rolagem: "Próxima" da paginação, ações da última linha, "Enviar/Baixar/Visualizar" | produtores e fazendas (todas menos 800 e 1920), biblioteca (320–390, 1024–1366), relatórios (1024–1366), talhões (1024) | Uma correção no shell: reservar espaço no fim do `<main>` para o botão. Resolve as 5 telas de uma vez |
| Calendário do dashboard com largura mínima de 370px | dashboard (320, 360) | Calendário se adapta abaixo de 370px (visão de lista ou semana no celular) |
| Conteúdo do histórico de cálculos com 332px | historico-calculos (320) | Achar o elemento de largura fixa e deixá-lo encolher |

**AA: contraste insuficiente em 7 telas** (dashboard, produtores, produtor-detalhe, fazendas,
fazenda-detalhe, talhao-detalhe, calculadora). Exemplos: texto branco sobre as cores de tipo de
operação (`--op-*`, 3,76:1) e sobre `bg-destructive`. Isso entra no guia de identidade do UI-04
(cor da marca e de estado com contraste verificado).

**Visto nos prints, mas sem checagem automática:**

- Dashboard em celular: os eventos do calendário ficam truncados até virar só o ícone e "(".
- Produtores em 390: o telefone quebra em 3 linhas e a tabela rola na horizontal.
- Revisar laudo: o subtítulo começa com ". Lido pela IA", porque falta o nome do arquivo antes do
  ponto.

**Limite do modo demo:** não há laudo de exemplo, então "revisar laudo" só é testada no estado
"Laudo não encontrado". Antes de redesenhar essa tela (Etapa 6), falta incluir um laudo extraído
em `src/dev/demo.ts`.

## Depois do UI-01 (06/10/2026)

O UI-01 tirou o botão flutuante do assistente (agora no cabeçalho) e levou a paleta da identidade
nova para o app inteiro. Suíte rodada com `PENDENTES` e `PENDENTES_AA` vazios:

- **Responsividade: de 27 para 3.** A primeira causa da tabela acima sumiu nas 5 telas. Restam o
  calendário do dashboard (320, 360) e o histórico de cálculos (320).
- **AA: de 7 para 5 telas.** Produtor e fazenda (detalhe) passaram só com a paleta. O que resta é de
  tela, com o seletor e a medida no relatório do axe: texto branco sobre a cor da operação
  (`bg-op-*`, de 2,95 a 4,21:1), o texto translúcido dos eventos do calendário e um texto a 85% de
  opacidade sobre o verde na calculadora (4,43:1).

Shell do UI-01 testado no navegador em `e2e/shell.spec.ts` (390 e 1366).

## Fim das pendências (09/10/2026)

`PENDENTES` e `PENDENTES_AA` vazios, nenhum teste pulado por `fixme`: `npm run test:e2e` com 261
testes passando (os pulados são só filtros de largura). Quem resolveu o quê está em `e2e/telas.ts`
e nas fichas de `docs/redesenho/telas/`. A visão do mês do agendamento entrou na suíte
(`dashboard-mes`). Daqui em diante, falha nova na suíte é regressão: corrige, não entra na lista.

## Correção

Uma tela por commit. Cada commit tira a tela de `PENDENTES` e anexa o antes e depois. O UI-02 só
termina com `PENDENTES` e `PENDENTES_AA` vazios e `npm run test:e2e` sem nenhum teste pulado por
`fixme`.
