# ADR-13 — Clima é um veredito no formulário de operação, não um painel

**Data**: 2026-08-18 | **Status**: aceita

## Contexto

A varredura do legado que fechou o escopo desta migração (12/08) tinha "clima" listado como se
fosse mais uma tela — um painel, parecido com "Área por cultura" no dashboard. Uma segunda
varredura, focada especificamente no backend e no `weather-widget.js` do legado, corrigiu esse
entendimento: **não existe painel de clima nenhum**. O que existe é um veredito agronômico dentro
do modal de agendar/editar operação (`OperacaoFormDialog`, usado tanto no talhão quanto no
formulário de operação do dashboard), que aparece só depois que tipo de operação + talhão + data
estão todos preenchidos — o backend precisa dos três pra avaliar risco
(`GET /weather/operation-risk?fieldId=&type=&date=`).

Ou seja: o clima não é informação de consulta passiva, é um alerta contextual no momento exato em
que o agrônomo está decidindo se agenda uma pulverização pra sexta-feira com previsão de chuva.

## Alternativas consideradas

Nenhuma alternativa de escopo foi cogitada depois da correção de entendimento — construir um
painel de clima que não existe no domínio real seria trabalho perdido. A decisão técnica real foi
**como disparar a consulta**:

1. **Token manual de requisição** (o padrão do legado, `weatherRequestToken`) — um contador
   incrementado a cada mudança de campo; a resposta só é aplicada se o token ainda bater no
   momento em que ela chega, descartando respostas fora de ordem na mão.
2. **`useQuery` do TanStack com `enabled` nos três campos** — a chave da query já muda a cada
   combinação de tipo/talhão/data; o próprio React Query cancela/descarta a requisição anterior
   quando uma nova chave entra, sem precisar de contador nenhum.

## Decisão

`useRiscoClimatico(fieldId, type, date)` com `enabled: !!fieldId && !!type && !!date` e
`staleTime` de 5 minutos (não faz sentido reconsultar em segundos — o clima não muda rápido o
suficiente pra justificar isso, e evita martelar o endpoint a cada keystroke antes do usuário
terminar de preencher).

Duas regras vieram direto do contrato do backend, valem registro porque não são óbvias pela UI:

- **A consulta nunca lança erro.** Falha vira `availability: 'UNAVAILABLE'` com uma `reason` —
  o componente sempre tem algo pra mostrar, nunca um estado de exceção não tratado.
- **O resultado nunca bloqueia o salvamento.** Mesmo com `safe: false` e riscos listados, o botão
  de salvar a operação continua habilitado — decisão do próprio backend: o agrônomo conhece a
  região e o talhão melhor do que a previsão consegue prever, o veredito informa, não impede.

## Consequências

- Zero código de coordenação manual de requisição concorrente — o `queryKey` troca, o React Query
  resolve.
- `PainelRiscoClimatico` (o componente que renderiza o veredito dentro do modal) não existe fora
  do contexto de um formulário de operação — não há rota, não há entrada no menu, porque não é
  uma tela.
- Quem for procurar "onde fica o clima" achando que é um painel do dashboard (como a primeira
  varredura sugeria) vai se confundir sem este registro — por isso o ADR existe.

## Condição de revisão

Se o backend um dia expuser previsão agregada por fazenda (não por operação específica), aí faz
sentido reconsiderar um painel de consulta — hoje o dado só existe no grão operação-talhão-data.
