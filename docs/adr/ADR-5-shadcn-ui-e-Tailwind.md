# ADR-5 — shadcn/ui + Tailwind substituindo Bootstrap e SweetAlert2

**Data**: 2026-08-12 | **Status**: aceita

## Contexto

O sistema usa Bootstrap 5.3 via CDN para grid e componentes, SweetAlert2 para confirmação e alerta,
e CSS próprio por página (4.591 linhas em 10 arquivos, sendo `dashboard.css` sozinho com 1.443).
Só `field-detail.html` tem **86 referências a modal**.

O redesign foi definido como "manter a identidade, modernizar" — não é redirecionamento visual.

## Alternativas consideradas

1. **React-Bootstrap** — menor distância do que existe, mantém as classes conhecidas. Mas herda o
   visual de Bootstrap, que é justamente o que dá ao sistema a cara de template, e mantém a
   acessibilidade dependendo de o dev lembrar dos atributos ARIA.
2. **MUI / Chakra** — completos, mas impõem identidade visual própria e um runtime de estilo. Sair
   da identidade atual contraria a decisão de escopo.
3. **shadcn/ui + Tailwind** — os componentes são **copiados para o repo**, não instalados como
   dependência opaca. Acessibilidade vem do Radix (foco, teclado, ARIA, portal).

## Decisão

Tailwind 4 com os tokens do projeto + shadcn/ui. `Dialog` e `AlertDialog` cobrem os modais do
Bootstrap **e** o papel do SweetAlert2 — duas dependências saem de uma vez.

Achado que sustentou a decisão: **a paleta do legado já era Tailwind puro.** `#3b82f6` é `blue-500`,
`#1e293b` é `slate-800`, `#e2e8f0` é `slate-200`, `#f8fafc` é `slate-50`. O mapeamento é fiel, não
uma reinterpretação — validado no navegador comparando valores computados.

Única mudança deliberada de identidade: **elevação sutil volta** (`0 1px 3px`) no lugar do flat
forçado. O `base.css` do legado zerava todas as sombras via `--shadow-*: none`, e o próprio arquivo
registra que o reset global `* { box-shadow: none !important }` foi revertido por acessibilidade.
Sombra leve devolve hierarquia sem trair o visual.

## Consequências

- Componente que está no repo é componente que dá pra ler, alterar e **explicar na banca**. Não há
  "é assim porque a biblioteca faz assim".
- Acessibilidade (foco visível, navegação por teclado, ARIA) passa a vir por padrão, em vez de
  depender de lembrete — hoje é o ponto mais fraco do sistema.
- Saem Bootstrap, SweetAlert2 e Font Awesome (substituído por `lucide-react`) do carregamento por
  CDN.
- Custo: os 86 modais de `field-detail` precisam ser reescritos como componentes. É a tela mais
  cara da migração e por isso tem a semana 3 inteira.

## Condição de revisão

Se aparecer necessidade de design system compartilhado com outro produto, aí Claude Design +
DesignSync entram na conversa. Para um TCC de tela única, não se paga.
