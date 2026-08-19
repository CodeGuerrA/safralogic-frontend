# ADR-10 — Streaming SSE do assistente sem biblioteca externa

**Data**: 2026-08-18 | **Status**: aceita

## Contexto

O backend expõe `POST /api/v1/ai/stream`, que devolve um corpo SSE (`data:{"delta":"..."}` ou
`data:{"event":"tool_start/done/error","tool":"..."}`) e **nunca manda um marcador de fim**
(`[DONE]` ou similar) — o fim da resposta é o próprio fechamento do stream HTTP.

O cliente precisa: autenticar a requisição (o endpoint exige Bearer), entrar na mesma fila de
refresh de 401 do resto do `client.ts` (ver o ADR-7 — sem isso, um GET e o stream tomando 401 ao
mesmo tempo disparariam dois refreshes concorrentes), decodificar UTF-8 corretamente através de
chunks partidos no meio de um caractere acentuado, e permitir cancelamento (botão "Parar" durante
o streaming).

## Alternativas consideradas

1. **`EventSource` nativo** — é a API do browser feita pra SSE, mas só faz `GET` e não aceita
   header `Authorization`. O endpoint exige POST com corpo (`{message, fileBase64, mimeType}`) e
   token Bearer. Descartado de saída — não dá pra usar.
2. **Biblioteca de SSE sobre fetch** (ex.: `@microsoft/fetch-event-source`, `eventsource-parser`) —
   resolve o parsing, mas não resolve a parte que mais importa aqui: reusar
   `attemptTokenRefresh()`, que é uma função **privada** do módulo `client.ts`. Import de uma lib
   externa não alcança esse estado interno; teria que expor o refresh publicamente só pra isso, ou
   duplicar a lógica de fila — os dois piores que o problema que resolveria.
3. **`postStream` dentro de `client.ts` + parser manual em gerador assíncrono** — mora ao lado de
   `getBlob()` no mesmo módulo, então `attemptTokenRefresh()` fica alcançável direto. O parser é
   ~30 linhas: decodifica com `{ stream: true }` (preserva estado entre chunks), separa por
   `/\r?\n/`, guarda a última linha parcial num buffer até o próximo chunk completá-la, e ignora
   JSON malformado sem nunca deixá-lo virar texto cru na tela.

## Decisão

`postStream()` em `client.ts`, `enviarMensagemAssistente()` como gerador assíncrono em
`api/assistente.ts` consumindo o `ReadableStream` devolvido.

Pontos que só ficam óbvios lendo o código, então valem registro aqui:

- **401 vindo do stream é seguro de repetir**: chega no cabeçalho, antes de qualquer byte do
  corpo — nenhum delta foi emitido, o backend nem gravou nada na memória da conversa. O retry
  reserializa o mesmo payload (`postStream(endpoint, data, signal, true)`), não há stream já
  consumido para reaproveitar.
- **JSON inválido nunca vira texto cru.** O parser do Service Worker do legado tinha esse bug —
  ver ADR-11 para o caso mais grave da mesma família (`innerHTML` sem sanitização).
- **`for await` no consumidor** deixa o cancelamento natural: abortar o `AbortSignal` e sair do
  laço, sem máquina de estados própria.
- **Watchdog de 60s** sem nenhum evento — abortado com um motivo (`MOTIVO_TEMPO_LIMITE`)
  distinguível de um cancelamento manual, pra mostrar mensagem diferente em cada caso.

## Consequências

- Zero dependência nova no `package.json` para streaming.
- O parser SSE é o ponto de maior densidade de bug possível deste recurso — por isso é a primeira
  coisa coberta por teste (`assistente.test.ts`): linha partida entre chunks, `\r\n`, JSON
  inválido, cauda sem `\n` final.
- Acopla `postStream` a `client.ts` por design — é a troca deliberada por reusar a fila de refresh
  em vez de duplicá-la. Se um dia o streaming precisar de infraestrutura própria (retry com
  backoff, múltiplos endpoints SSE), vale revisitar.

## Condição de revisão

Se o backend passar a expor mais de um endpoint de streaming com necessidades de retry
diferentes, vale extrair um `streamRequest` genérico em vez de crescer `postStream` caso a caso.
