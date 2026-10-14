# Protótipo do UI-04 para aprovação

**Onde abrir:** `npm run dev` e `http://localhost:5173/prototipo`. A rota só existe em
desenvolvimento, fica fora do login e não entra no build de produção. A barra escura no topo
troca de página.

**Como verificar no navegador:** `npx playwright test e2e/prototipo.spec.ts --project=w390 --project=w1440`
(38 testes: cada página renderiza sem erro, sem rolagem lateral e sem violação AA; todos os botões e
links são clicados um a um sem erro; menu, gaveta, modal, estados da lista e busca com o comportamento
esperado). Só visuais no protótipo, sem ação ainda: Assistente, Editar, Abrir calculadora, Mais
ações, Nova operação, Nova visita, "Ações de..." de cada produtor, Próxima, Baixar PDF, Ver o laudo e
Agendar operação; os links das linhas apontam para âncoras sem destino. A ação real vem com cada
tela, na Etapa 6.

O protótipo tem um exemplo de cada tipo de tela. As outras telas do sistema seguem o mesmo
padrão do tipo a que pertencem (lista, ficha, formulário, documento ou painel).

| Página | O que mostra | Prints |
|---|---|---|
| Identidade | Cores, tipo, espaço e raio, com o contraste medido | `prints/guia-identidade-{1440,390}.jpg` |
| Lista | Produtores, com os 4 estados (seletor "controle do protótipo") | `prints/prototipo-lista-{1440,390}.jpg` |
| Ficha | Talhão 12, a direção Apple+EarthEye com os ajustes aprovados | `prints/prototipo-ficha-{1440,390}.jpg` |
| Formulário | "Cadastrar produtor" no modal padrão do UI-03 | `prints/prototipo-modal-erros-1440.jpg`, `prints/prototipo-modal-390.jpg` |
| Documento | Recomendação de calagem, com a conta e a assinatura | `prints/prototipo-documento-{1440,390}.jpg` |
| Painel | Agendamento | `prints/prototipo-painel-{1440,390}.jpg` |

Menu e gaveta: `prints/prototipo-gaveta-390.jpg`, `prints/prototipo-menu-recolhido-1440.jpg`.

## O que aprovar, por card

### UI-04 · Redesenho

| Critério | No protótipo | Como foi verificado |
|---|---|---|
| Uma ação principal por tela | Um botão verde por página; ações de seção neutras | Leitura das 6 páginas |
| Rótulos com as palavras do agrônomo | "Cadastrar produtor", "Abrir calculadora", "Necessidade de calcário", "Agendar operação" | Vocabulário em `PRODUCT.md` |
| Estados vazio, carregando e erro com próximo passo | Lista: "Cadastrar o primeiro produtor", "Tentar de novo", "Limpar busca" | Seletor de estado na lista |
| Confirmação após salvar | "Produtor salvo" (sonner, ADR-14) | Script: 30/30 checagens do modal |
| AA | Contraste medido no guia | axe nas 6 páginas e no modal com erros, 390 e 1440: zero violação grave |
| Nenhum antipadrão | Lista do impeccable (piso até o Carlos responder) | Auditoria abaixo |

### UI-01 · Barra lateral (desenhada aqui, implementada na Etapa 4)

| Critério | No protótipo | Verificado (script) |
|---|---|---|
| Agrupar itens | Cadastros, Conhecimento | print |
| Nome acessível com o menu recolhido, também por teclado | `aria-label` no link + dica que abre no Tab | OK |
| Lembrar o estado recolhido | Guarda no navegador | OK, depois de recarregar |
| Gaveta do celular fecha com Esc e toque fora | Gaveta (Sheet) sobre o Dialog do Radix | OK, e o foco volta ao botão de menu |
| Tirar o "Módulo N" do topo | Cabeçalho só com menu e assistente | print |

### UI-03 · Modais (base desenhada aqui, aplicada aos 9 na Etapa 5)

| Critério | No protótipo | Verificado (script, 1440 e 390) |
|---|---|---|
| Título diz a ação | "Cadastrar produtor" | OK |
| Erro embaixo do campo dizendo como corrigir | "Você digitou 9 números. O CPF tem 11 e o CNPJ tem 14." | OK, ligado ao campo por `aria-describedby`, foco no primeiro erro |
| Botão principal diz o que faz | "Salvar produtor" | OK |
| Confirmar ao fechar com alteração não salva | Esc, toque fora, X e Cancelar perguntam "Descartar o cadastro?" | OK; sem alteração fecha direto |
| Tela cheia no celular | Cabeçalho e rodapé fixos | OK, 390×844 |

## Auditoria de antipadrões (impeccable, `craft-floor.md`)

Corrigidos durante a rodada: rótulo acima do título no documento (o tipo foi para dentro do
título), desfoque decorativo no cabeçalho, círculo no satélite imitando um contorno que não
existe, seleção de texto e cursor sem a cor da identidade.

Mantidos com justificativa de referência real: a faixa de indicadores do painel (Plausible,
Cloudflare Radar) e o número grande da área do talhão (IBGE Cidades).

## Pendências com o Carlos

- **Aprovar o protótipo** (com o Rubatto). As Etapas 4 a 6 só começam depois.
- **Vocabulário:** "laudo" ou "análise de solo"; "Agendamento" ou outro nome para a tela inicial.
- **As 9 larguras**, a **origem dos "22 antipadrões"** e se as **18 telas** são as 18 páginas.
- **Qual é o modal "laudo"** do UI-03: o de envio (`UploadAnaliseSoloDialog`) ou o de
  diagnóstico (`DiagnosticoLaudoDialog`).
- **Com que acesso o produtor e o técnico entram:** o backend só tem os papéis AGRONOMO e DEV.
