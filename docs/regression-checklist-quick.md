# Checklist Regressivo Rapido

Data: 2026-03-01  
Escopo: frontend SafraLogic (cards FRONTEND 1-9)

## 1) Smoke tecnico executado

- [x] Sintaxe JavaScript dos arquivos alterados
  - Comando: `node --check` em todos os `.js` modificados
  - Resultado: `ALL_JS_CHECK_OK 17`
- [x] Remocao de `confirm()` nativo
  - Comando: `rg -n "\\bconfirm\\(" js views index.html dashboard.html forgot-password.html -S`
  - Resultado: sem ocorrencias
- [x] Existencia das paginas principais
  - `index.html`
  - `forgot-password.html`
  - `dashboard.html`
  - `views/profile.html`
  - `views/settings.html`
  - `views/reports.html`
  - `views/field-detail.html`

## 2) Checklist funcional rapido (manual)

### Autenticacao
- [ ] Login abre dashboard
- [ ] Link "Recuperar senha" abre `forgot-password.html`
- [ ] Fluxo de recuperar senha exibe feedback visual adequado

### Navegacao e layout
- [ ] Sidebar sem sobreposicao indevida no desktop/mobile
- [ ] Links de Perfil e Configuracoes funcionam
- [ ] Sem scroll horizontal indevido em telas principais

### Notificacoes e confirmacoes
- [ ] Confirmacoes destrutivas usam modal padronizado
- [ ] Erros relevantes geram `NotificationSystem.error`
- [ ] Busca vazia sem spam (toast apenas por pausa/Enter)

### Relatorios
- [ ] Tela de relatorios abre via menu
- [ ] Geracao de relatorio funciona no fluxo frontend
- [ ] Download/Reenvio no historico com feedback visual

### Field Detail - Visitas
- [ ] Criar/editar visita no ciclo atual
- [ ] Upload/preview/remocao de fotos no modal
- [ ] Lightbox de fotos abre com navegacao
- [ ] Filtros avancados (texto, data, severidade) funcionam

### Field Detail - Operacoes
- [ ] Filtros avancados (texto, status, tipo, data) funcionam
- [ ] "Pulverizacao" cobre itens de "Aplicacao"
- [ ] Paginacao e info `X-Y de Z` funcionam

### Field Detail - Analise de Solo
- [ ] Filtros avancados (texto, data, profundidade) funcionam
- [ ] Paginacao da tabela funciona
- [ ] Empty state correto para "sem dados" vs "sem resultado"

### Responsividade
- [ ] Validar 1440px
- [ ] Validar 1024px
- [ ] Validar 768px
- [ ] Validar 480px

## 3) Criterio rapido de aceite

Aceitar regressao rapida quando:
- smoke tecnico estiver 100% OK
- nao houver erro de console bloqueante
- checklist manual acima estiver concluido sem regressao critica
