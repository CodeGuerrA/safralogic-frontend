# ADR-12 — Relatórios: metadado antes do PDF, envio sem log real

**Data**: 2026-08-18 | **Status**: aceita

## Contexto

Documentação e Relatórios cruza produtor → fazenda → talhão → ciclo pra montar um PDF, e tem duas
armadilhas herdadas do backend/legado que não são óbvias olhando só a tela final.

**1. Geração devolve metadado, nunca os bytes.** `POST /reports/generate` responde um objeto
`Relatorio` (id, tipo, data, nome do arquivo...) — o PDF em si só existe atrás de
`GET /reports/{id}/pdf`, endpoint separado. Tratar a resposta do POST como se já contivesse o
arquivo (ou tentar adivinhar a URL do PDF a partir do ID sem essa segunda chamada) quebra
silenciosamente.

**2. O botão de envio do legado é decorativo.** O modal de "enviar por WhatsApp/e-mail" do sistema
anterior monta os links via `wa.me/...` e `mailto:...` inteiramente no cliente — não existe
`POST /reports/{id}/report_sends` de verdade no backend. O legado até *tenta* chamar um endpoint
de log de envio depois de abrir o link, mas ele responde 404 sempre; o erro é engolido em
silêncio. Ou seja: o "histórico de envios" nunca existiu, apesar da UI sugerir que sim.

## Alternativas consideradas (para o item 2, que foi levado ao Rubatto antes de codar)

1. **Portar só `wa.me`/`mailto:`, sem fingir que existe log de envio** — paridade visual com o
   legado (o agrônomo continua podendo abrir o WhatsApp Web ou o cliente de e-mail já com o
   relatório referenciado), mas sem reintroduzir a chamada fantasma que sempre dava 404.
2. **Cortar o botão de envio, deixar só download** — mais simples, evita replicar um recurso que
   já era decorativo no sistema anterior; mas tira uma conveniência que o usuário final (o
   agrônomo, não o admin) usava na prática, mesmo sem o log funcionar.

## Decisão

- **Geração/preview**: `gerarRelatorio()` chama `POST /reports/generate`, invalida a query de
  `relatorios` e devolve o metadado; o PDF em si só é buscado via `getBlob()` contra
  `GET /reports/{id}/pdf` no momento do preview ou download — nunca antes, nunca cacheado como se
  fosse parte do metadado.
- **Envio (opção 1)**: `EnviarRelatorioDialog` monta os links client-side (`wa.me/<numero>?text=`,
  `mailto:?subject=&body=`) com o mesmo texto padrão do legado, e **não chama nenhum endpoint de
  log**. O comentário no próprio componente registra o porquê, pra quem ler o código não precisar
  reconstruir esse raciocínio.

## Consequências

- Sem chamada fantasma a um endpoint que sempre respondia 404 — um try/catch silencioso a menos,
  uma fonte de "por que isso falha sempre e ninguém percebe" a menos.
- Se o backend algum dia implementar `report_sends` de verdade, o ponto de entrada já está
  isolado em `EnviarRelatorioDialog.enviar()` — trocar de "abrir link" para "abrir link + registrar"
  é uma mudança local, não uma re-arquitetura.
- `PreviewPdfDialog`, construído genericamente durante a etapa de Visitas técnicas (upload/preview
  de laudo de análise de solo), foi reaproveitado sem modificação para o preview de relatório —
  confirma que valia a pena construí-lo genérico da primeira vez.

## Condição de revisão

Se o backend publicar `POST /reports/{id}/report_sends` funcional, revisar esta decisão e conectar
o envio ao log real — o ponto de troca já está isolado, ver acima.
