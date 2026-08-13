# ADR-8 — Motion para interação, CSS para movimento ambiente

**Data**: 2026-08-12 | **Status**: aceita

## Contexto

Rubatto e Carlos decidiram que a migração para React é também de design, com "animações
interessantes e componentes mais interessantes". Eu havia recomendado o contrário — congelar a
arquitetura de informação e gastar o orçamento só em execução — e a decisão deles prevaleceu.

O playbook da empresa manda passar por ADR qualquer lib nova, e registra que as skills de
animação/3D **não** devem ser usadas em dashboard e CRUD interno. Isso não proíbe animação;
delimita qual.

## Alternativas consideradas

1. **Só CSS (`transition` e `@keyframes`)** — zero dependência e ótimo para movimento contínuo.
   Mas não resolve bem animação de saída (elemento que sai do DOM some antes de animar) nem
   transição de layout, que são justamente os casos que fazem a interface parecer cuidada.
2. **Motion (ex-Framer Motion)** — resolve entrada, saída via `AnimatePresence`, gestos e
   `layout`/`layoutId`. Custo: ~130 kB no bundle (o bundle foi de 374 kB para 507 kB).
3. **GSAP** — mais poderoso em timeline, mas o forte dele é animação dirigida por scroll e
   sequência complexa, que não é o problema de um sistema de gestão.

## Decisão

Motion, com uma regra de divisão explícita:

- **Motion** para o que reage ao usuário ou ao ciclo de vida do React: entrada em cascata, saída
  de modal e de item de lista, hover e tap, transição de rota, `layout` em lista que reordena.
- **CSS** para movimento ambiente e contínuo: halos de fundo, pulsação, skeleton. Anima no
  compositor, não custa JavaScript, não é interrompido por re-render e cai sozinho no guard de
  `prefers-reduced-motion` que já existe no `index.css`.

Toda animação respeita `prefers-reduced-motion` — via `useReducedMotion()` no Motion e via a
media query global no CSS.

## Consequências

- Bundle cresce ~130 kB (~42 kB gzip). Aceitável para uso interno em desktop, e mitigável com
  code splitting por rota quando as rotas de comparação saírem.
- Ganha-se o que CSS puro não entrega: modal que sai animando, lista que reordena suavemente,
  feedback de formulário.
- Risco real a vigiar: **sistema que o agrônomo usa oito horas por dia com animação chamativa
  vira irritação na terceira vez.** A régua é movimento que informa (de onde veio, o que mudou),
  não que enfeita. Duração curta em micro-interação; movimento ambiente lento e discreto.
- Animação **não é verificável no painel de preview** (ele monta o DOM mas não pinta — ver
  `Conhecimento/preview-server-e-node-do-nvm`). Validação visual depende do navegador do Rubatto.

## Condição de revisão

Se o bundle virar problema ou se na prática só usarmos entrada e hover, Motion sai e vira CSS
puro. Reavaliar quando as 14 telas estiverem migradas e der para ver o uso real.
