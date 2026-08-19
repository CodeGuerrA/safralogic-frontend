# ADR-3 — A SPA elimina o Service Worker do assistente de IA

**Data**: 2026-08-12 | **Status**: aceita

## Contexto

O assistente de IA usa streaming SSE. No sistema atual, cada tela é um documento HTML separado, e
**navegar entre telas recarrega a página e mata o stream no meio**. Se o usuário perguntasse algo
e clicasse em outro talhão, a resposta se perdia.

A solução construída foi um Service Worker (`ai-sw.js`, ~250 linhas) que segura o `fetch` fora do
ciclo de vida da página, guarda os tokens acumulados no IndexedDB e devolve os eventos para a UI
via `BroadcastChannel`. O `ai-assistant-service.js` ainda mantém dois caminhos: via SW quando
disponível, e `sendMessageDirect()` como fallback.

É uma solução engenhosa para um problema causado pela arquitetura de múltiplas páginas.

## Alternativas consideradas

1. **Portar o Service Worker para o React** — preserva o comportamento e a "prova de esforço"
   visível no repo. Mas mantém ~250 linhas de infraestrutura (IndexedDB, BroadcastChannel,
   coordenação de jobs, dois caminhos de código) resolvendo um problema que a SPA não tem.
2. **Remover, com o stream vivendo em contexto React** — em SPA a navegação não recarrega a
   página, então o `fetch` sobrevive naturalmente à troca de rota. Um contexto React segurando o
   estado do stream entrega o mesmo comportamento observável.

## Decisão

Remover o Service Worker. O streaming vira `fetch` + `ReadableStream` dentro de um contexto React,
montado acima do router.

O comportamento que o usuário percebe é idêntico: começar uma pergunta, navegar para outra tela e
a resposta continua chegando.

## Consequências

- Saem ~250 linhas de `ai-sw.js` mais o caminho duplo em `ai-assistant-service.js`. Some também a
  detecção de suporte (`'serviceWorker' in navigator && 'BroadcastChannel' in window`) e o
  fallback.
- **Some um ponto de falha em demo**: Service Worker tem ciclo de vida próprio (`skipWaiting`,
  `clients.claim`, `controllerchange`), cacheia de forma agressiva e é a causa clássica de "na
  minha máquina funcionava" — exatamente o que não se quer no dia da apresentação.
- Perde-se persistência do stream se a aba for **fechada**. O SW também não resolvia isso de forma
  útil (o job ficava no IndexedDB, mas nenhuma tela reconstrói conversa a partir dele). Não é
  regressão real.
- Na banca, a explicação fica mais forte, não mais fraca: "a arquitetura anterior precisava de um
  Service Worker porque cada tela era um documento; com SPA o problema deixa de existir" demonstra
  entendimento da causa, não só do código.

## Condição de revisão

Se aparecer requisito de continuar o stream com a aba fechada, ou notificação de conclusão fora da
aba, aí o Service Worker volta — mas por Push API e com propósito próprio, não como remendo de
navegação.
