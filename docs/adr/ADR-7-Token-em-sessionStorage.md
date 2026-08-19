# ADR-7 — Token JWT em `sessionStorage`, mantido

**Data**: 2026-08-12 | **Status**: aceita (decisão herdada, reafirmada)

## Contexto

Este ADR não muda nada. Ele registra uma decisão que já estava certa no código e não estava
registrada em lugar nenhum além de um comentário — que é a definição de decisão perdida.

O `token-service.js` guarda o access token e o refresh token do Keycloak em `sessionStorage`, com
a justificativa escrita no cabeçalho do arquivo.

## Alternativas consideradas

1. **`localStorage`** — o padrão que a maioria dos tutoriais usa. Persiste entre sessões, então o
   usuário não precisa logar de novo. Mas o token sobrevive ao fechamento do navegador e fica
   exposto a qualquer XSS por tempo indeterminado.
2. **`sessionStorage`** — limpo automaticamente ao fechar a aba. Reduz a janela de exposição ao
   tempo da sessão. Para sistema B2B, em que o usuário trabalha numa sessão de trabalho e fecha, é
   o comportamento adequado.
3. **Cookie `httpOnly`** — a solução realmente resistente a XSS, já que o JavaScript não alcança o
   token. Exige mudança no backend (o Spring Security precisa emitir e ler o cookie, e entra
   CSRF na conversa, hoje descartado por a auth ser stateless).

## Decisão

Manter `sessionStorage`.

Registrado como ADR porque **o Rubatto vai ser perguntado sobre isso na banca**. "Por que não
localStorage?" é pergunta provável, e a resposta boa não é "foi o que veio no código" — é a janela
de exposição, e saber qual seria a solução definitiva e por que ela não coube.

## Consequências

- Usuário precisa logar de novo ao fechar a aba. É custo de usabilidade aceito conscientemente.
- Continua exposto a XSS durante a sessão. Por isso o XSS achado no widget de IA
  (`marked.parse()` → `innerHTML` sem sanitização) não é problema isolado: **um XSS ali alcança o
  token**. A migração fecha isso com `react-markdown`, que não usa `innerHTML`.
- Cookie `httpOnly` fica registrado como melhoria de backend, com a justificativa, em
  `docs/BACKEND_IMPROVEMENTS.md`.

## Condição de revisão

Se o backend passar a emitir cookie `httpOnly`, o frontend simplifica: some o `TokenService`
inteiro e o interceptor de 401 passa a lidar só com o refresh, não com armazenamento.
