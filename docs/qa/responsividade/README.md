# UI-02 · Responsividade

Suíte Playwright que abre as 18 telas de `src/pages` em 9 larguras, no modo demo (sem backend),
e verifica:

- **rolagem horizontal** da página ou da área de conteúdo;
- controle (link, botão, campo) **fora da tela** ou **cortado** pelo contêiner;
- controles **sobrepostos** (botão dentro de campo, como "mostrar senha", é de propósito e não conta);
- elemento **fixo cobrindo controle mesmo no fim da rolagem** (no meio da rolagem é normal);
- **AA** com axe (WCAG 2.1 A/AA, só impacto serious/critical), em 390 e 1440.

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

## Pendências com o Carlos

- **As 9 larguras** ainda são provisórias: 320, 360, 375, 390, 414, 768, 1024, 1280, 1440. Para
  trocar, basta editar `LARGURAS` em `e2e/telas.ts`.
- **As 18 telas** são as 18 páginas de `src/pages` (uma por rota em `App.tsx`).

## Relatório "antes" (05/10/2026, commit 7309be7)

[antes/README.md](antes/README.md). Gerado antes de qualquer correção. Duas execuções seguidas
deram resultado idêntico.

**Responsividade: 30 combinações tela × largura falham, por 3 causas.**

| Causa | Telas e larguras | Correção prevista |
|---|---|---|
| Botão do assistente (fixo, canto inferior direito) cobre o último controle da página, mesmo no fim da rolagem: "Próxima" da paginação, ações da última linha, "Enviar/Baixar/Visualizar" | produtores e fazendas (todas as larguras), biblioteca (320–390, 1024, 1280), relatórios (1024, 1280), talhões (1024) | Uma correção no shell: reservar espaço no fim do `<main>` para o botão. Resolve as 5 telas de uma vez |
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

## Correção

Uma tela por commit. Cada commit tira a tela de `PENDENTES` e anexa o antes e depois. O UI-02 só
termina com `PENDENTES` e `PENDENTES_AA` vazios e `npm run test:e2e` sem nenhum teste pulado por
`fixme`.
