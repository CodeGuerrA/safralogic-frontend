---
version: 1
slug: "lculadora-calculadoraagronomicadialog-tsx-c89b22e2"
primary_target: "src/pages/CalculadoraTalhaoPage.tsx"
related_targets: ["src/features/talhoes/calculadora/instrumento"]
---

# Surface brief — Calculadora agronômica do talhão

## Scope and mode

Operate. Superfície inteira dentro do mundo visual do SafraLogic: a calculadora sai do modal
de abas e vira página do talhão (rota própria, dentro do shell do portal, com volta ao talhão).

## Audience, job, constraints

- Agrônomo/consultor, no escritório e no campo com o mesmo peso (desktop e celular completos).
- Trabalho: transformar o laudo em dose e recomendação auditável, entregue ao produtor.
- Restrições: cálculo só no backend (o front não recalcula); cada passo cita manual e tabela;
  nenhum atalho inventa valor de laudo (PRNT nunca inferido); AA de contraste; resultado ao vivo.

## Direction contract

THESIS: A calculadora do talhão como instrumento de mesa: visor, teclas de método, registradores
da amostra e uma fita que imprime o cálculo linha a linha com o manual de cada passo. Recusa o
formulário com cartão de resultado e o modal de abas.

OWN-WORLD: Inter e esmeralda #047857 do portal sobre #f8fafc; visor verde-profundo #0b2e22 com
números Inter tabulares grandes em branco; teclas de método como fileira física com estado
pressionado; registradores com unidade e faixa plausível acopladas ao campo; fita em papel
branco com borda picotada, linhas numeradas, expressão em mono (dado, não enfeite) e a fonte
em texto corrido.

STORY: O agrônomo traz o laudo ou digita, aperta a tecla do método (a UF sugere qual), vê a
dose mudar no visor enquanto digita, confere na fita cada passo com os próprios números e o
manual, e salva no histórico para a recomendação.

FIRST VIEWPORT: Desktop, 8/12 à esquerda: visor com a dose do talhão em ~48px, t/ha e área;
fileira de teclas; grade de registradores; bloco calcário e aplicação. 4/12 à direita: fita
lida como recibo (resultado à direita; fórmula, números, origem das letras, valor exato e
manual por passo), sem ficar fixa ao rolar; "Salvar no histórico" logo abaixo do resultado
(ação primária). O histórico fica em página própria (/talhoes/:id/calculadora/historico).
Celular: o visor vira barra fixa no rodapé com o número principal; a fita abre abaixo.

FORM: Instrumento com fita de cálculo — posição 6 da lista ordenada; seed 7cddcf71.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Referências estudadas (inspiração para superar)

- SoilTune (calculadora de calagem): adotar duas colunas, visor, puro × produto × total,
  passo a passo com números; superar o fator de MO sem fonte, os chips que chutam CTC,
  caixa alta/mono de enfeite, resultado só após clique e longe do formulário no celular.
- The Yield Grid: adotar faixa válida ao lado do rótulo; superar coluna única sem resultado
  ao vivo nem passo a passo.

## Unresolved

- Formato do passo a passo vindo do backend (lista estruturada por método) — definir no plano.
- Exportar a fita para o relatório do talhão — fora desta rodada.

## Motion (motion-design)

Personalidade: Corporate — instrumento de precisão. Easing assinatura cubic-bezier(0.2, 0, 0, 1);
durações 120 / 220 / 320 ms; entrada 30-50% mais longa que a saída. Nunca contar o número
(odômetro atrapalha a leitura exata).

1. Visor (momento principal): o valor novo troca de uma vez — o antigo sai 4px e opacidade
   (120 ms, ease-in), o novo entra 4px vindo da direção da mudança (de baixo se subiu, de
   cima se desceu; 180 ms, ease-out). Secundário: chip de variação ("+0,42 t/ha") que aparece
   junto e some em 1,5 s. Ambiente: linha fina no topo do visor enquanto o backend recalcula
   (debounce 300 ms); o número antigo fica a 60% até o novo chegar.
2. Fita: só as linhas que mudaram se movem — entram 8px de baixo com cascata de 30 ms (total
   < 200 ms, como papel saindo da impressora); o valor alterado ganha fundo esmeralda-claro
   que esmaece em 600 ms. Linhas iguais ficam paradas.
3. Teclas de método: pressão scale 0,97 (120 ms); o indicador da tecla ativa desliza até a
   nova (layoutId, 220 ms); o visor troca de conteúdo com o mesmo padrão do item 1.
4. Celular: a barra fixa com o número principal sobe 24px + opacidade quando o visor sai da
   tela (220 ms entrada, 150 ms saída).

Reduced motion (useReducedMotion): sem deslocamento; troca instantânea; mantém só o fundo de
destaque da fita e o chip de variação, estáticos.
