---
name: SafraLogic
description: Sistema de gestão agronômica para agrônomo, técnico e produtor; sério, calmo e legível no campo.
colors:
  fundo: "#f5f7f5"
  texto: "#171c18"
  cartao: "#ffffff"
  apoio: "#edf1ee"
  texto-secundario: "#565d57"
  divisoria: "#dce1dd"
  borda-de-campo: "#878e88"
  marca: "#047857"
  marca-escura: "#065f46"
  marca-clara: "#e5f9ee"
  selecao: "#c7efd9"
  sucesso: "#15803d"
  sucesso-forte: "#166534"
  sucesso-claro: "#e2f9e6"
  alerta: "#b25000"
  alerta-forte: "#92400e"
  alerta-claro: "#ffefd7"
  erro: "#c4001a"
  erro-forte: "#991b1b"
  erro-claro: "#ffedeb"
  op-plantio: "#059669"
  op-colheita: "#d97706"
  op-pulverizacao: "#0284c7"
  op-adubacao: "#7c3aed"
  op-calagem: "#e11d48"
  op-outro: "#64748b"
  visor: "#0b2e22"
  moldura: "#0d3b2a"
  moldura-texto-secundario: "#c3d3cb"
  moldura-selecionado: "#1d5640"
typography:
  numero:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.03em"
  titulo:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.214
    letterSpacing: "-0.022em"
  secao:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.012em"
  destaque:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.412
    letterSpacing: "-0.005em"
  corpo:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  meta:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.385
    letterSpacing: "normal"
  legenda:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.333
    letterSpacing: "normal"
rounded:
  selo: "9999px"
  dica: "8px"
  controle: "8px"
  botao: "8px"
  cartao: "16px"
  modal: "20px"
spacing:
  linha: "12px"
  bloco: "20px"
  secao: "32px"
  pagina-celular: "16px"
  pagina-computador: "24px"
components:
  botao-principal:
    backgroundColor: "{colors.marca}"
    textColor: "#ffffff"
    rounded: "{rounded.botao}"
    padding: "0 24px, altura 48px (lg)"
  botao-secundario:
    backgroundColor: "{colors.cartao}"
    textColor: "{colors.texto}"
    rounded: "{rounded.botao}"
    padding: "0 16px, altura 40px"
  acao-de-secao:
    backgroundColor: "{colors.cartao}"
    textColor: "{colors.texto}"
    rounded: "{rounded.botao}"
    padding: "0 12px, altura 36px (sm), borda da cor dos campos"
  cartao:
    backgroundColor: "{colors.cartao}"
    textColor: "{colors.texto}"
    rounded: "{rounded.cartao}"
    padding: "20px"
  campo:
    backgroundColor: "{colors.cartao}"
    textColor: "{colors.texto}"
    rounded: "{rounded.controle}"
    padding: "0 12px, altura 44px, borda {colors.borda-de-campo}"
  selo:
    backgroundColor: "{colors.apoio}"
    textColor: "{colors.texto}"
    rounded: "{rounded.selo}"
    padding: "4px 10px"
---

# Design System: SafraLogic

Derivado do que foi construído no UI-04 (outubro de 2026), não de intenção. Fonte dos valores:
`src/index.css` (`:root` e `@theme`). Guia visual navegável em `/prototipo` (só em
desenvolvimento) e uma ficha por tela em `docs/redesenho/telas/`.

## 1. Overview

Ferramenta de trabalho para quem cuida de lavoura: o agrônomo no escritório e no campo, e agora
também o técnico e o produtor leigos (ver `PRODUCT.md`). A tela é clara e quieta, com neutros
tingidos de verde, para o dado agronômico (dose, área, data da operação) ser o que chama atenção.
A direção validada foi "Apple + EarthEye": hierarquia por tipo e espaço, quase sem sombra, cor só
onde ela informa.

Uma tela, uma ação principal (o único botão verde). Todo estado sem conteúdo diz o próximo
passo. Toda ação que grava confirma com um aviso ("Fazenda salva"). Os textos usam as palavras
do agrônomo: laudo é o PDF do laboratório, análise de solo é o exame, "Agendamento" é a tela
inicial.

## 2. Colors

### Marca
- **marca `#047857`**: ação principal, foco, item ativo do menu, seleção. 5,5:1 com branco.
- **marca-escura `#065f46`**: hover da ação principal. **marca-clara `#e5f9ee`**: fundo de
  destaque suave. **selecao `#c7efd9`**: texto selecionado (`::selection`).

### Neutros (tingidos de verde, matiz 150)
- **fundo `#f5f7f5`**, **cartão `#ffffff`**, **apoio `#edf1ee`** (selos, linhas de dia, hover).
- **texto `#171c18`** (16:1 no fundo), **texto-secundário `#565d57`** (6,3:1).
- **divisoria `#dce1dd`** é decorativa (1,3:1); **borda-de-campo `#878e88`** tem 3,4:1 (WCAG
  1.4.11), porque o campo precisa ser visto como campo.

### Estado
Sucesso, alerta e erro, cada um com o tom forte (texto) e o claro (fundo do selo). Branco sobre
sucesso 5,0:1, alerta 5,2:1, erro 6,3:1.

### Categorias de operação
Seis cores (`op-*`) que distinguem plantio, colheita, pulverização, adubação, calagem e outro.
Validadas para daltonismo, com ícone próprio como segunda pista.

### Named Rules
- **Cor tem função.** Verde é ação; sucesso/alerta/erro são estado; `op-*` é categoria. Tipo de
  item da biblioteca, por exemplo, vai em selo neutro: praga não é erro.
- **Categoria é ponto, não fundo.** Ponto colorido + texto escuro (`SeloOperacao`, pílulas do
  calendário, agenda). Texto branco sobre a cor da categoria reprova no AA (2,95:1 a 4,21:1).
- **Sem opacidade em texto.** Texto a 80% ou 85% caiu abaixo de 4,5:1 três vezes no projeto;
  use `texto-secundario`.

## 3. Typography

Uma família só, Inter Variable. Escala em `@theme`, usada pelos utilitários `text-*`:

### Hierarchy
- **numero** (40px): o dado grande das faixas de resumo (área do talhão, contagens da agenda).
- **titulo** (28px): o `h1` de cada página, no `CabecalhoPagina` ou no `CabecalhoDetalhe`.
- **secao** (20px): `h2` das seções, título de modal.
- **destaque** (17px): marca no menu, título de aviso.
- **corpo** (15px): texto e campos. **meta** (13px): linha de apoio, erro sob o campo, cabeçalho
  de tabela. **legenda** (12px): título de grupo do menu.

### Named Rules
- **Título é da página**, não do cabeçalho do app: um `h1` por tela.
- **Sem rótulo em caixa alta acima do título** e sem gradiente em texto (os dois saíram do login).
- Números com `tabular-nums` em tabela, hora e área.

## 4. Elevation

Plana por padrão: cartões com borda `divisoria` e sem sombra. Sombra só no que flutua sobre a
página: modal, gaveta, menu suspenso, aviso e o cartão do login sobre a foto.

### Named Rules
- **Profundidade por borda e fundo**, não por sombra empilhada.

## 5. Components

Peças em `src/components` (base) e `src/components/ui` (primitivas Radix no estilo shadcn).

### Botões
`Button` com `rounded-botao` (8px, o mesmo canto dos campos, como na Emater e no OrqObras; a
pílula ficou só para selo de estado). Principal verde, `size="lg"` no cabeçalho, largura total
no celular. Secundário: cartão com borda da cor dos campos. A ação de uma seção (`Secao`) é o
secundário `sm`: sem borda ela só parecia botão no hover. Todo botão encolhe para 0,97 ao
pressionar e tem no mínimo 44px em tela de toque. Em página com dois formulários (perfil), o
botão só fica verde no formulário alterado.

### Cadastros
Modal em seções numeradas (`FormSection`: número, título, uma frase, selo "Opcional"), resumo ao
lado no computador e abaixo no celular, e rodapé com Cancelar à esquerda e, à direita, "Faltam N
itens para …" e a ação (`ModalPadrao` com `resumo`, `faltam` e `paraQue`). Padrão do "Agendar
visita" da Emater Goiás, escolhido pelo Carlos em 14/10/2026.

### Telas
Conteúdo alinhado à esquerda junto da barra lateral (`w-full max-w-7xl`; perfil e configurações
`max-w-2xl`), nunca centralizado com `mx-auto`. O agendamento abre no calendário do mês.

### Cabeçalhos
`CabecalhoPagina` (título, linha de apoio, ação) nas listas e formulários; `CabecalhoDetalhe`
nas fichas (trilha, título, Editar, ação principal e "Mais ações", onde fica Excluir).

### Listas
`TabelaDados`: busca, ordenação, paginação. No celular a linha vira um bloco (1ª coluna em cima,
as outras embaixo; `meta.celular: 'oculta'` tira uma coluna). A 1ª coluna é link para a ficha.
Vazio, busca sem resultado e erro no `Aviso`, sempre com o próximo passo.

### Fichas
`Secao` (título, contagem, ação neutra), faixa de resumo (`ResumoTalhao`, `ResumoFazenda`,
`ResumoProdutor`: número grande, rótulo, e "Precisa de atenção" em vermelho só com atraso) e a
`Superficie` (branca, com abas `Tabs` ou `SuperficieTitulo`) em que tabela, lista e aviso perdem a
própria moldura (`useMoldura`). A lista de filhos (talhões da fazenda, fazendas do produtor) é
`TabelaDados` com atrasados no topo, busca, 20 por página e a ação na linha da busca.

### Modais
`ModalPadrao`: tela cheia no celular, cabeçalho e rodapé fixos; fechar com alteração pergunta
"Descartar …?". Título diz a ação ("Cadastrar fazenda"), botão diz o que faz ("Salvar fazenda").
`ConfirmacaoExclusao` é `AlertDialog` (anunciado como alerta, toque fora não fecha).

### Navegação
Moldura verde (`moldura`): a barra do topo e a barra lateral na mesma cor, com o conteúdo num
painel claro de canto arredondado (`rounded-tl-modal`, só no computador). Pedido do Carlos em
15/10/2026, na referência que ele fez para a Asbraer: o sistema estava "só uma cor". Texto branco
(12,6:1), secundário `moldura-texto-secundario` (7,9:1), item ativo em `moldura-selecionado` com o
ícone em `primary-light`. Na moldura o anel de foco é branco (classe `.moldura`). Desde 16/11/2026
o menu fica sempre aberto, com o nome em cada item, e todo bloco tem tópico: "Dia a dia" (fixo, sem
seta: Assistente e Agendamento), "Cadastros" e "Consultas" (abrem e fecham pelo título; o menu lembra
o que foi fechado e o tópico da página aberta nunca fica fechado). A conta mora no pé do menu; não há
barra no topo do computador. No celular, cabeçalho branco com menu, marca, Assistente e conta, e a
gaveta verde com o mesmo menu. O protótipo do UI-04 (`/prototipo`) mantém a barra clara aprovada
(`.identidade-aprovada`).

### Avisos
`sonner` (ADR-14), um só no app: verbo no particípio ("Laudo enviado"). Erro não vai em aviso:
fica sob o campo ou no estado de erro da tela.

## 6. Do's and Don'ts

### Do:
- Um botão verde por tela; o resto neutro.
- Dizer o próximo passo em todo vazio e erro ("Cadastrar o primeiro talhão", "Tentar de novo").
- Escrever o que falta em palavras ("Sem e-mail", "Nenhum talhão") em vez de "—".
- Testar cada tela nas 9 larguras e no axe (`npm run test:e2e`); falha nova é regressão.
- Carregar sob demanda o que é pesado e secundário (calendário do mês, mapa).

### Don't:
- Texto branco sobre cor de categoria, texto com opacidade, gradiente em texto.
- Faixa colorida na lateral de cartão ou pílula (side-tab): use ponto.
- Animação contínua que não responde a ação de quem usa (os feixes do login saíram).
- Elemento flutuante fixo sobre o conteúdo: o botão do assistente cobria o último controle de
  cinco telas.
- Clique só no `<tr>` ou no `<li>`: o teclado precisa de link ou botão.
