# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Agrônomo e consultor técnico** que atende produtores rurais. Usa o sistema tanto no
  escritório (computador, com o laudo de solo em PDF aberto, montando a recomendação)
  quanto no campo (celular, durante a visita ao talhão). Os dois contextos têm o mesmo
  peso: desktop e celular precisam ser igualmente completos.
- **Produtor rural e técnico agrícola sem familiaridade com software** (incluídos no
  card UI-04, out/2026). Usam o mesmo sistema e não podem depender de treinamento: a tela
  precisa dizer o que fazer em seguida, com as palavras que o agrônomo usa no campo, sem
  jargão de sistema ("módulo", "registro", "entidade"). O produtor também recebe a
  recomendação assinada pelo agrônomo.
- **Acesso (verificado no backend em 2026-10-06):** só existem os papéis `AGRONOMO` e `DEV`
  (`UserRole.java`). Não há conta de produtor nem de técnico; a interface é desenhada para que
  quem não domina software consiga usar as contas existentes. Criar acesso próprio para eles é
  trabalho do backend, fora dos cards de interface.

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
- **Vocabulário da interface**: um nome por coisa, o mesmo em menu, título, botão e
  mensagem. Termos em uso hoje: produtor, fazenda, talhão, ciclo de safra, visita técnica,
  operação (plantio, colheita, pulverização, adubação, calagem), cálculo, recomendação,
  biblioteca agrícola, relatório.
- **Laudo × análise de solo** (decidido em 2026-10-06): **laudo** é o documento que o
  laboratório emite (o PDF: enviar, abrir, revisar a leitura do laudo); **análise de solo** é o
  exame e os resultados (teores, camadas, interpretação). Ex.: "Enviar laudo", "Laudos de análise
  de solo", "Revisar leitura do laudo".
- **Tela inicial:** "Agendamento", o nome que os usuários já conhecem do sistema antigo, também
  na mensagem de erro ("Não deu para carregar o agendamento").
- Stack: Vite 8, React 19, TypeScript, Tailwind CSS 4, shadcn/ui adaptado, TanStack Query,
  React Hook Form + Zod, Motion.

## Brand Commitments

- Nome SafraLogic. A calculadora pode evoluir para uma linguagem visual própria, desde que
  combine com o portal (decisão de 2026-09-28). Pedido do Carlos (áudio de 2026-10-01):
  manter e refinar o conceito de "instrumento" da calculadora, mais bonita e mais detalhada.
- **Tom** (pedido do Carlos, 2026-10-01): empresarial e sério, **cor só no que importa**
  (estado e ação principal), nunca como enfeite.
- **Voz**: frase curta, verbo no imperativo no botão ("Salvar fazenda", não "Enviar"), erro
  que diz o que aconteceu e como corrigir, sem pedir desculpa e sem culpar o usuário. Toda
  ação salva confirma o que foi feito, com o mesmo verbo do botão.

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
5. **Quem nunca usou entende sozinho**: uma ação principal por tela, e toda tela vazia,
   carregando ou com erro diz qual é o próximo passo (card UI-04).

## Accessibility & Inclusion

- Exigência: WCAG 2.1 AA, foco visível, navegação por teclado e texto além da cor.
- Estado em 2026-10-05 (axe, `docs/qa/responsividade/antes/`): contraste insuficiente em 7
  das 18 telas (texto branco sobre as cores de operação e de erro, 3,76:1). Ainda não
  cumprido.
- Alvo de toque de pelo menos 44px no celular (uso no campo).
