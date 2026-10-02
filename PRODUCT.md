# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Agrônomo e consultor técnico** que atende produtores rurais. Usa o sistema tanto no
  escritório (computador, com o laudo de solo em PDF aberto, montando a recomendação)
  quanto no campo (celular, durante a visita ao talhão). Os dois contextos têm o mesmo
  peso: desktop e celular precisam ser igualmente completos.
- **Produtor rural**, que recebe a recomendação assinada pelo agrônomo.

## Product Purpose

Plataforma de gestão agronômica: produtores → fazendas → talhões e, no talhão, o ciclo de
safra com visitas técnicas, operações agrícolas e análise de solo, além do assistente de IA
e da geração de relatórios.

A calculadora agronômica transforma o laudo de solo em recomendação: índices do complexo
sortivo, balanço de cátions, calagem (saturação por bases e índice SMP) e gessagem. O
resultado **vira recomendação entregue ao produtor**, assinada pelo agrônomo — por isso
precisa ser auditável.

## Positioning

Cada número sai com a fórmula, o manual oficial que a sustenta (Embrapa, IAC, RS/SC,
CFSEMG), as premissas e os limites do método — e pode ser preenchido a partir do laudo lido
pela IA, que é reconferido contra os índices impressos e contra faixas plausíveis antes de
chegar à conta.

## Operating Context

- O laudo de solo chega em PDF de laboratórios diferentes, em unidades diferentes
  (cmolc/dm³, mmolc/dm³, mg/dm³).
- A recomendação segue o manual da região da fazenda (UF): RS/SC pelo índice SMP; Cerrado
  e SP pela saturação por bases; gesso pela Circular Técnica 32 no Cerrado.
- O resultado é salvo no histórico do talhão e alimenta relatórios.

## Capabilities and Constraints

- Cálculos no backend (Spring Boot), com arredondamento ABNT NBR 5891 e snapshot do
  método usado; o frontend não recalcula nem converte unidades.
- **Sem manual, não entra**: nenhuma fórmula, fator ou atalho sem fonte primária.
- **Nenhum atalho inventa valor de laudo**: o PRNT é do calcário e nunca é inferido da
  cultura; nada de CTC por textura ou valor "típico".
- Textos da interface em português do Brasil; identificadores técnicos em inglês.
- Stack: Vite 8, React 19, TypeScript, Tailwind CSS 4, shadcn/ui adaptado, TanStack Query,
  React Hook Form + Zod, Motion.

## Brand Commitments

- Nome SafraLogic. A calculadora pode evoluir para uma linguagem visual própria, desde que
  combine com o portal (decisão de 2026-09-28).

## Evidence on Hand

- Laudos reais já processados no ambiente local (ANDA, UNISC, AGROLAB) usados como
  oráculo de testes.
- Não há depoimentos, clientes, métricas de uso ou preços confirmados: não inventar.

## Product Principles

1. **Auditável antes de bonito**: todo número mostra de onde veio (manual, tabela, passo a
   passo com os valores do usuário).
2. **O agrônomo decide**: o sistema avisa (divergência, valor atípico, região), nunca
   bloqueia nem preenche por ele o que é decisão técnica.
3. **Fiel ao manual**: segue a fonte primária ao pé da letra; divergência de uma fonte
   secundária é resolvida pela primária.
4. **Escritório e campo**: a mesma tarefa precisa caber no computador e no celular.

## Accessibility & Inclusion

- Contraste WCAG AA, foco visível, navegação por teclado e texto além da cor (padrão já
  aplicado no portal).
