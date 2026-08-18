# ADR-11 — Markdown do assistente sem `innerHTML` (corrige XSS do legado)

**Data**: 2026-08-18 | **Status**: aceita

## Contexto

O widget de IA do sistema anterior (`legacy/js/components/ai-chat-widget.js`, 1113 linhas)
renderiza a resposta do assistente com `marked.parse(text, { renderer })` e joga o HTML resultante
direto em `element.innerHTML` — três pontos no arquivo fazem isso, o pior deles na linha 188:

```js
contentDiv.innerHTML = renderMd(lastEmptyAi.content);
```

Esse ponto em especial é o mais grave porque **não é a resposta chegando ao vivo** — é o histórico
sendo **relido do `localStorage` e re-renderizado** ao reabrir o widget. Se o backend (ou qualquer
coisa que consiga escrever naquela chave de `localStorage`) devolvesse markdown contendo
`<img src=x onerror=alert(1)>` ou um link `javascript:`, o payload persistiria e executaria toda
vez que o usuário reabrisse a conversa — um XSS armazenado, não refletido.

O backend não sanitiza a resposta do modelo antes de mandar — não é razoável esperar que sanitize
(é um LLM gerando texto livre); a responsabilidade de nunca produzir HTML executável a partir de
markdown não confiável é do cliente.

## Alternativas consideradas

1. **Sanitizar o HTML do `marked` antes do `innerHTML`** (ex.: DOMPurify) — resolve o XSS, mas
   mantém a classe inteira de risco: qualquer novo campo de markdown, qualquer novo remark plugin,
   qualquer regressão na config de sanitização reabre o buraco. É reagir ao sintoma.
2. **`react-markdown` sem `rehype-raw`** — `react-markdown` nunca gera `dangerouslySetInnerHTML`;
   ele converte a árvore markdown direto em elementos React. `rehype-raw` é a extensão que
   permitiria HTML bruto embutido no markdown virar DOM real — **decisão deliberada: não
   instalar**. Sem ele, `<img onerror=...>` no texto vira literalmente o texto `<img onerror=...>`
   na tela, nunca um elemento. A classe de vulnerabilidade deixa de existir estruturalmente, não
   por configuração que alguém pode remover sem perceber o motivo.

## Decisão

`react-markdown@9` + `remark-gfm@4` (já estavam no `package.json` sem uso — ver ADR original de
dependências), sem `rehype-raw`. Tabelas GFM habilitadas (o prompt do backend força a IA a
respondê-las nesse formato). Links externos sempre com `target="_blank" rel="noopener noreferrer"`
via um `Components` customizado passado ao `Markdown`.

## Consequências

- **Nenhuma tag HTML do texto do assistente vira DOM.** Testado explicitamente
  (`MarkdownMensagem.test.tsx`): `<img onerror>` vira texto visível, `javascript:` não vira
  `href`.
- Performance: `MarkdownMensagem` quebra o texto em blocos memoizados (só o bloco ainda "aberto"
  do streaming reparseia a cada token) — sem isso, `react-markdown` reparseando a string inteira
  acumulada a cada delta seria O(n²) no comprimento da resposta, o mesmo custo que o `innerHTML =
  renderMd(acumulado)` do legado já tinha, só que sem o risco de segurança.
- Se algum dia for necessário HTML bruto vindo do backend (não é o caso hoje — a IA só produz
  markdown), a decisão de habilitar `rehype-raw` precisa vir com uma camada de sanitização
  explícita, nunca como reflexo de "faltou um plugin".

## Condição de revisão

Nenhuma prevista — a ausência de `rehype-raw` é o que garante essa classe de bug fechada. Revisar
só se o contrato do backend mudar para incluir HTML confiável de propósito.
