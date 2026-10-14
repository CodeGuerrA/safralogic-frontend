# UI-04 F2: a direção "Apple + EarthEye" contra as referências reais

Mock: `.impeccable/mocks/compare/apple.html` (prints `apple-1440.png`, `apple-390.png`), ficha do talhão.
Régua: o DNA das 25 referências reais em `.impeccable/refs/quadro-ui04.md`. Os shots do Dribbble que deram
origem ao "EarthEye" não contam como evidência.

## Veredito: manter a direção, com 5 ajustes

O mock já faz a maior parte do que as referências reais fazem. O que ele inventa sem respaldo é pouco, e
está concentrado em navegação e em excesso de verde.

## Manter (confirmado por referência real)

| No mock | Confirmado por |
|---|---|
| Nome grande, linha de contexto (safra, fazenda, produtor) e ações à direita | Companies House, GitHub issue |
| Número grande com unidade colada e menor ("148,5 ha") | IBGE Cidades ("225.696 pessoas") |
| Estado com ponto + texto ("Hoje", "Pendente", "Finalizada"), nunca só cor | GitHub (Open), INMET (escala com texto) |
| Barra segmentada com legenda ("1 de 3 concluída") | Cloudflare Radar (Bot / Human) |
| Listas com título + uma linha de metadados; no celular empilham, sem tabela | GitHub Issues 390, Companies House 390 |
| Pares rótulo + valor em "Detalhes" | Companies House, Embrapa |
| Sidebar clara com grupos ("Cadastros", "Conhecimento") | shadcn `sidebar-01`, Untitled UI `sidebar-sections-subheadings` (atende o "agrupar itens" do UI-01) |
| Contraste: todas as cores de texto do mock passam AA (verde 5,48:1; laranja 5,20:1; vermelho 6,25:1; cinza 6,35:1 no branco) | cálculo WCAG; resolve o 3,76:1 das telas atuais |

## Ajustar

1. **Verde demais.** "Calculadora" (botão), "+ Nova operação", "+ Nova visita" e "Encerrar" são todos verdes.
   As referências têm **uma** ação principal colorida por tela (GitHub "New issue", GOV.UK "Continuar"). As
   ações de seção passam para texto neutro; o verde fica no botão principal e no estado "concluído".
2. **Botão flutuante do assistente cobre conteúdo** (no 1440 ele já está em cima de "Detalhes"). É o mesmo
   defeito que o relatório "antes" do UI-02 achou em 5 telas. O Cloudflare Radar põe o "Ask AI" no cabeçalho.
   Proposta: o assistente vira item da navegação/cabeçalho, sem botão flutuante.
3. **Contadores ao lado de cada item do menu** (8, 12, 12, 7): nenhuma referência real faz isso na navegação,
   e para o leigo "8" ao lado de "Agendamento" não diz o quê. Proposta: tirar, ou manter só onde há pendência,
   com texto acessível ("8 operações pendentes").
4. **Atalho "⌘K" na busca**: atalho de teclado não serve ao público leigo nem ao celular. A busca fica, o
   atalho sai da vista.
5. **Satélite**: nenhuma referência real usa, é o elemento de identidade (o lugar onde o design "gasta" a
   ousadia). Fica, com duas condições: aparece só na ficha da fazenda e do talhão, e a legenda deixa claro que
   o ponto é a **localização da fazenda**, não o contorno do talhão (o backend só tem lat/long).

## Descartar (ou decidir)

- **Barra de abas no celular** (Agenda, Produtores, Talhões, Assistente, Mais). Esconde "Fazendas" atrás de
  "Mais", duplica a navegação e não está em nenhum card: o UI-01 pede **gaveta** que fecha com Esc e toque
  fora. Proposta: gaveta (Sheet do shadcn) no celular, sem barra de abas.

## Decisões do Rubatto (05/10/2026)

- **Celular: só gaveta.** Botão de menu no topo abre a gaveta (Sheet do shadcn) com os mesmos grupos da
  sidebar. Sem barra de abas.
- **Assistente no cabeçalho**, como o "Ask AI" do Cloudflare Radar. Sai o botão flutuante; a causa 1 do
  relatório "antes" do UI-02 some junto.
- **Confirmação após salvar com o `sonner` do shadcn** (dependência nova, com ADR).
- Os 5 ajustes acima ficam valendo para o protótipo.

## O mock não cobre (entra no protótipo, F4)

Lista, formulário, documento e painel. O DNA de cada um já está nos `design-dna.json`; os pontos mais fortes:
- formulário para leigo com uma pergunta por vez e um botão na largura toda (GOV.UK, Tesouro);
- recomendação como documento: tipo, resumo, escopo do manual ("Cerrado, Embrapa"), assinatura e CREA (GOV.UK, DOU);
- resumo do cálculo como fita: valores alinhados à direita e total em destaque (Stripe Checkout);
- painel com faixa de indicadores e uma série no gráfico (Plausible).
