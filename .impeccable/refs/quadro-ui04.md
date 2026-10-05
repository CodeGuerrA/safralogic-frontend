# Quadro de referências do UI-04

Capturado em 2026-10-05 com Chromium (Playwright 1.60), 1440×900 e 390×844. 25 referências reais, 14 brasileiras, todas abertas sem login. Dribbble e mocks não contam para o critério.

**Como ler:** as referências respondem **o que** cada tipo de tela precisa (estrutura, texto, estados). As bibliotecas respondem **com que peças**: o código vem do shadcn (Radix, a primitiva do projeto) e o Untitled UI entra como especificação visual. Os componentes gratuitos do Untitled UI dependem de `react-aria-components`, e o projeto mantém uma primitiva só.

**Complementares (não contam para os 5):** Aegro, Cropwise, Climate FieldView e Conta Azul, que exigem login e só aparecem em prints oficiais.

## Lista

Aplica em: produtores, fazendas, talhoes, biblioteca, relatorios, historico-calculos.

| # | Referência | | 1440 | 390 |
|---|---|---|---|---|
| 1 | [cepea-indicador-soja](https://www.cepea.esalq.usp.br/br/indicador/soja.aspx) | BR | ![](lista/1-cepea-indicador-soja-1440.jpg) | ![](lista/1-cepea-indicador-soja-390.jpg) |
| 2 | [mapa-lista-de-paineis](https://indicadores.agricultura.gov.br/zarc/index.htm) | BR | ![](lista/2-mapa-lista-de-paineis-1440.jpg) | ![](lista/2-mapa-lista-de-paineis-390.jpg) |
| 3 | [govbr-servicos](https://www.gov.br/pt-br/servicos) | BR | ![](lista/3-govbr-servicos-1440.jpg) | ![](lista/3-govbr-servicos-390.jpg) |
| 4 | [github-issues](https://github.com/microsoft/playwright/issues) |  | ![](lista/4-github-issues-1440.jpg) | ![](lista/4-github-issues-390.jpg) |
| 5 | [companies-house-busca](https://find-and-update.company-information.service.gov.uk/search?q=farm) |  | ![](lista/5-companies-house-busca-1440.jpg) | ![](lista/5-companies-house-busca-390.jpg) |

| Padrão | Visto em | Peça (shadcn / projeto) | Spec Untitled UI |
|---|---|---|---|
| Título + contagem + uma única ação principal ao lado do título | GitHub Issues ("New issue" único verde); Companies House | PageHeader próprio + Button primary | page header com ação |
| Abas ou filtro de estado com contagem ("Abertas 194 · Fechadas 17.923") | GitHub Issues; Companies House (abas All/Companies/Officers) | Tabs (Radix) ou ToggleGroup | tabs |
| No celular a linha vira bloco empilhado: título, depois metadados em cinza numa linha; nunca rolagem horizontal da tabela | GitHub 390; Companies House 390. Contra-exemplo: MAPA Lista de Painéis 390 corta a coluna Descrição | TabelaDados atual (TanStack) com renderização em lista abaixo de md | table (layout de cartão no mobile) |
| Estado com ícone + texto, nunca só cor | GitHub (ícone Open + texto) | Badge com ícone | badges |
| Unidade explícita junto do número, com a nota da unidade | CEPEA ("Reais por saca de 60 kg") | formatadores.ts + rótulo de coluna com unidade | — |
| Metadados secundários numa linha só, em tom neutro | GitHub (#id · autor · há 1h) | texto muted | table cell secundária |

**Não fazer:** MAPA Lista de Painéis em 390: tabela de 3 colunas estoura e corta a descrição (o mesmo defeito da nossa tela de produtores no relatório "antes") · gov.br Listagem de Órgãos: lista sem contagem nem estado, só links

**Vocabulário do campo:** "R$ por saca de 60 kg" (CEPEA): unidade do campo escrita por extenso

## Ficha

Aplica em: produtor-detalhe, fazenda-detalhe, talhao-detalhe.

| # | Referência | | 1440 | 390 |
|---|---|---|---|---|
| 1 | [ibge-cidades-municipio](https://cidades.ibge.gov.br/brasil/go/rio-verde/panorama) | BR | ![](ficha/1-ibge-cidades-municipio-1440.jpg) | ![](ficha/1-ibge-cidades-municipio-390.jpg) |
| 2 | [embrapa-publicacao](https://www.embrapa.br/busca-de-publicacoes/-/publicacao/1077387/efeito-da-calagem-e-gessagem-na-acidez-do-solo-em-sistema-plantio-direto-na-amazonia) | BR | ![](ficha/2-embrapa-publicacao-1440.jpg) | ![](ficha/2-embrapa-publicacao-390.jpg) |
| 3 | [embrapa-alice-registro](https://www.alice.cnptia.embrapa.br/alice/handle/doc/1190409) | BR | ![](ficha/3-embrapa-alice-registro-1440.jpg) | ![](ficha/3-embrapa-alice-registro-390.jpg) |
| 4 | [companies-house-empresa](https://find-and-update.company-information.service.gov.uk/company/00445790) |  | ![](ficha/4-companies-house-empresa-1440.jpg) | ![](ficha/4-companies-house-empresa-390.jpg) |
| 5 | [github-issue](https://github.com/microsoft/playwright/issues/43117) |  | ![](ficha/5-github-issue-1440.jpg) | ![](ficha/5-github-issue-390.jpg) |

| Padrão | Visto em | Peça (shadcn / projeto) | Spec Untitled UI |
|---|---|---|---|
| Nome grande, identificador logo abaixo, depois as ações | Companies House (TESCO PLC / Company number); GitHub issue (título #43117) | CabecalhoDetalhe.tsx existente, refinado | — |
| Abas para as áreas do registro (Visão geral / Histórico / Pessoas) | Companies House; GitHub (Code/Issues/Pull requests) | Tabs (Radix) | tabs |
| Pares rótulo regular + valor em destaque, empilhados; prazos por extenso ("vence em 26 ago 2027") | Companies House; Embrapa publicação (rótulo: valor com divisórias) | lista de descrição (dl) própria | — |
| Número grande com unidade colada e menor, ano/data da medição no rótulo | IBGE Cidades ("225.696 pessoas", "[2022]") | IndicadorCard.tsx refinado | metric (ver dashboards) |
| Dados laterais numa coluna à direita que desce para o fim no celular; vazio dito em palavras ("Ninguém atribuído") | GitHub issue (Assignees: No one assigned) | grid 2 colunas → 1 | — |
| Estado em pílula com ícone + texto perto do título | GitHub (Open) | Badge | badges |

**Não fazer:** Embrapa publicação: duas ações de mesmo peso no fim ("Mais informações" e "Baixar PDF"), sem ação principal

**Vocabulário do campo:** IBGE: "População no último censo [2022]": o rótulo diz o quê e de quando

## Formulario

Aplica em: calculadora, login, recuperar-senha, redefinir-senha, definir-senha, perfil, configuracoes, modais do UI-03.

| # | Referência | | 1440 | 390 |
|---|---|---|---|---|
| 1 | [bcb-calculadora-do-cidadao](https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores) | BR | ![](formulario/1-bcb-calculadora-do-cidadao-1440.jpg) | ![](formulario/1-bcb-calculadora-do-cidadao-390.jpg) |
| 2 | [tesouro-simulador](https://www.tesourodireto.com.br/simulador/) | BR | ![](formulario/2-tesouro-simulador-1440.jpg) | ![](formulario/2-tesouro-simulador-390.jpg) |
| 3 | [correios-precos-e-prazos](https://www2.correios.com.br/sistemas/precosprazos/) | BR | ![](formulario/3-correios-precos-e-prazos-1440.jpg) | ![](formulario/3-correios-precos-e-prazos-390.jpg) |
| 4 | [govuk-calculadora-de-ferias](https://www.gov.uk/calculate-your-holiday-entitlement/y) |  | ![](formulario/4-govuk-calculadora-de-ferias-1440.jpg) | ![](formulario/4-govuk-calculadora-de-ferias-390.jpg) |
| 5 | [stripe-checkout](https://checkout.stripe.dev/checkout) |  | ![](formulario/5-stripe-checkout-1440.jpg) | ![](formulario/5-stripe-checkout-390.jpg) |

| Padrão | Visto em | Peça (shadcn / projeto) | Spec Untitled UI |
|---|---|---|---|
| Uma pergunta por vez quando o usuário é leigo: a pergunta é o título, explicação curta em linguagem simples, opções grandes | GOV.UK calculadora de férias (390); Tesouro Direto (cartões de objetivo) | Dialog/página + RadioGroup grande | radio-buttons |
| Etapas numeradas visíveis quando o fluxo tem mais de uma etapa | Tesouro Direto (01 — 02) | stepper (registro @stepper) ou próprio | progress-indicators |
| Um único botão principal, na largura toda no celular, com verbo do que faz | GOV.UK ("Continuar"); Stripe ("Pagar") | Button primary | button |
| Método escolhido por abas, com o link da metodologia junto do formulário | BCB Calculadora do Cidadão (Índices / TR / Selic + "Metodologia") | Tabs + link para a fonte (manual) | tabs |
| Resumo do cálculo: linhas de valor alinhadas à direita, ajuste visível, total em destaque | Stripe Checkout (Subtotal → desconto → Total due) | fita da calculadora (instrumento) com tabular-nums | — |
| Configurações como lista de interruptores agrupados por seção | Stripe (Payment setup / Customer details) | Switch (Radix) em grupos | toggle |

**Não fazer:** BCB Calculadora do Cidadão: rótulo alinhado à direita, campo minúsculo, "MM/AAAA" dentro do rótulo e dois botões de mesmo peso ("Corrigir valor" e "Voltar")

**Vocabulário do campo:** Tesouro: "O que você quer conquistar com o seu investimento?": pergunta na língua de quem usa, não do sistema

## Documento

Aplica em: revisar-laudo, relatorios (PDF), calculadora (recomendação).

| # | Referência | | 1440 | 390 |
|---|---|---|---|---|
| 1 | [dou-materia](https://www.in.gov.br/web/dou/-/portaria-agu-n-318-de-2-de-outubro-de-2026-736289333) | BR | ![](documento/1-dou-materia-1440.jpg) | ![](documento/1-dou-materia-390.jpg) |
| 2 | [conab-boletim-safra-graos](https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/safras/safra-de-graos/boletim-da-safra-de-graos/boletim-da-safra-de-graos) | BR | ![](documento/2-conab-boletim-safra-graos-1440.jpg) | ![](documento/2-conab-boletim-safra-graos-390.jpg) |
| 3 | [govbr-pagina-de-servico](https://www.gov.br/pt-br/servicos/consultar-cadastro-de-pessoas-fisicas) | BR | ![](documento/3-govbr-pagina-de-servico-1440.jpg) | ![](documento/3-govbr-pagina-de-servico-390.jpg) |
| 4 | [govuk-guia](https://www.gov.uk/guidance/rules-for-farmers-and-land-managers-to-prevent-water-pollution) |  | ![](documento/4-govuk-guia-1440.jpg) | ![](documento/4-govuk-guia-390.jpg) |
| 5 | [github-readme](https://github.com/microsoft/playwright) |  | ![](documento/5-github-readme-1440.jpg) | ![](documento/5-github-readme-390.jpg) |

| Padrão | Visto em | Peça (shadcn / projeto) | Spec Untitled UI |
|---|---|---|---|
| Tipo do documento acima do título, resumo de uma frase logo abaixo | GOV.UK guia ("Guidance" + resumo) | cabeçalho de documento | — |
| Metadados de origem: de quem, publicado em, atualizado em | GOV.UK guia; CONAB (Publicado em / Atualizado em); DOU (edição, seção, página) | dl compacta | — |
| Aviso de escopo em destaque ("Aplica-se à Inglaterra") | GOV.UK guia | faixa de escopo: "Manual: Cerrado (Embrapa)" / "RS/SC (SMP)" | alert |
| Assinatura no fim e aviso de validade | DOU (assinatura + "não substitui a versão certificada") | rodapé do PDF/recomendação: agrônomo, CREA, data | — |
| Sumário quando o documento é longo; linha de texto curta (≤ 75 caracteres) | GOV.UK guia (Contents); GitHub README | nav de âncoras | — |
| Página de serviço: título, uma ação ("Iniciar") e as seções em sanfona (O que é / Quem pode / Etapas) | gov.br página de serviço (390) | Accordion (Radix) — dependência nova | — |
| Versões em lista com datas de publicação e atualização | CONAB boletim (12º, 11º levantamento...) | histórico de cálculos | — |

**Não fazer:** DOU: três botões de mesmo peso em caixa alta ("VERSÃO CERTIFICADA", "DIÁRIO COMPLETO", "IMPRESSÃO")

**Vocabulário do campo:** CONAB: "12º Levantamento - Safra 2025/26": numeração e safra do jeito que o setor fala

## Painel

Aplica em: dashboard (Agendamento). Clima não é painel (ADR-13): a escala do INMET serve ao veredito de clima do formulário de operação.

| # | Referência | | 1440 | 390 |
|---|---|---|---|---|
| 1 | [agritempo](https://www.agritempo.gov.br/) | BR | ![](painel/1-agritempo-1440.jpg) | ![](painel/1-agritempo-390.jpg) |
| 2 | [inmet](https://portal.inmet.gov.br/) | BR | ![](painel/2-inmet-1440.jpg) | ![](painel/2-inmet-390.jpg) |
| 3 | [plausible-demo](https://plausible.io/plausible.io) |  | ![](painel/3-plausible-demo-1440.jpg) | ![](painel/3-plausible-demo-390.jpg) |
| 4 | [grafana-play](https://play.grafana.org/) |  | ![](painel/4-grafana-play-1440.jpg) | ![](painel/4-grafana-play-390.jpg) |
| 5 | [cloudflare-radar](https://radar.cloudflare.com/) |  | ![](painel/5-cloudflare-radar-1440.jpg) | ![](painel/5-cloudflare-radar-390.jpg) |

| Padrão | Visto em | Peça (shadcn / projeto) | Spec Untitled UI |
|---|---|---|---|
| Faixa de indicadores no topo: rótulo pequeno, número grande, variação com seta; cor só na seta | Plausible (6 KPIs); Cloudflare Radar | IndicadorCard.tsx refinado | metric |
| Um gráfico principal, uma série, cor só na série | Plausible | chart (Recharts, já no projeto) | charts-base |
| Período e escopo no canto superior direito ("Últimos 28 dias", "Mundo") | Plausible; Radar | Select | select |
| Cada bloco: título, uma frase do que mostra e ajuda (?) | Cloudflare Radar | Card + Tooltip | tooltip |
| Barra segmentada de proporção com rótulo e % | Radar (Bot 64,1% / Human 35,9%) | barra própria (div) | progress-indicators |
| Tabela com barra de proporção atrás da linha | Plausible (Top pages) | TabelaDados + barra de fundo | table |
| Escala de alerta com texto + cor (Perigo potencial / Perigo / Grande perigo) | INMET (avisos meteorológicos) | Badge de risco no PainelRiscoClimatico | badges |
| Estado de carregamento com esqueleto no formato do conteúdo | Radar (esqueletos por bloco) | ui/skeleton.tsx existente | loading-indicator |

**Não fazer:** INMET: banner, cores saturadas e ícones de clipart competindo; Agritempo: mapas em carrossel sem legenda legível

**Vocabulário do campo:** Agritempo: "Condições para Colheita", "Condições para Tratamento Fitossanitário", "Geada (3 °C) - Previsão de Danos Agrícolas para 24h", "Disponibilidade de Água no Solo"
