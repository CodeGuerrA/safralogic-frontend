# SafraLogic Frontend - Plano de Implementacao

Data de referencia: 2026-03-01
Escopo: somente cards FRONT-END da lista A FAZER (Trello SafraLogic), mantendo stack e visual atuais.

## 1. Problema
- Business problem: o frontend possui lacunas de responsividade, feedback ao usuario, fluxos ausentes (recuperar senha, perfil, configuracoes) e inconsistencias de paginacao/filtros.
- User pain: uso em mobile e retornos de acao incompletos/inconsistentes, dificultando confianca e produtividade.
- Success metric: 100% dos 9 cards FRONT-END entregues na ordem do Trello, com criterios de aceite validados por card e sem regressao visual.

## 2. Escopo
### In scope
1. Arrumar Responsividade do Sistema Web.
2. Organizar e Padronizar Notificacoes do Sistema.
3. Implementacao de Tela de Geracao e Envio de Relatorios.
4. Ajustes de Paginacao e Padronizacao de Interface.
5. Realizar a implementacao da tela de recuperar senha.
6. Implementar Tela de Pefil do Usuario.
7. Implementar Tela de Configuracoes.
8. Upload e Preview de Fotos nas Visitas Tecnicas.
9. Filtros Avancados nas Listagens.

### Out of scope
- Cards BACKEND/IA (Vector Store RAG e ChatMemory).
- Qualquer alteracao de regra de negocio fora do que cada card descreve.

### Dependencias
- Projeto atual em HTML5 + CSS3 + Vanilla JS + Bootstrap 5.3.
- NotificationSystem existente.
- Servicos/mocks atuais do frontend.

### Constraints
- Sem troca de stack.
- Sem novas libs de toast/modal.
- Manter identidade visual atual.
- Acoes destrutivas com confirmacao.

## 3. Ordem Oficial de Execucao (imutavel)
1. Arrumar Responsividade do Sistema Web. (https://trello.com/c/MYojeSO5)
2. Organizar e Padronizar Notificacoes do Sistema (https://trello.com/c/PEFeVMHS)
3. Implementacao de Tela de Geracao e Envio de Relatorios (https://trello.com/c/3V3XdWCz)
4. Ajustes de Paginacao e Padronizacao de Interface (https://trello.com/c/bx5I5WUp)
5. Realizar a implementacao da tela de recuperar senha. (https://trello.com/c/XU3hJ2YE)
6. Implementar Tela de Pefil do Usuario (https://trello.com/c/tUcvLgaH)
7. Implementar Tela de Configuracoes (https://trello.com/c/ID6FUmg2)
8. Upload e Preview de Fotos nas Visitas Tecnicas (https://trello.com/c/mZdeGNb9)
9. Filtros Avancados nas Listagens (https://trello.com/c/53lJCulT)

## 4. Plano de Implementacao por Card (ordem interna obrigatoria)

### Card 1 - Responsividade
1. Layout Geral
2. Sidebar
3. Tabelas e Listagens
4. Formularios
5. Modais
6. Botoes e Componentes Interativos
7. Testes por breakpoints (>=1440, 1024, 768, 480)

### Card 2 - Notificacoes
1. Substituir confirm() nativo
2. Corrigir erros silenciosos com NotificationSystem.error()
3. Cobrir notificacoes faltantes por modulo
4. Cobrir notificacoes adicionais necessarias
5. Padronizar mensagens
6. Verificacao funcional em todos os modulos listados

### Card 3 - Relatorios
1. Acesso pela sidebar
2. Selecao obrigatoria de talhao
3. Selecao do tipo de relatorio
4. Geracao e armazenamento de PDF
5. Padrao profissional de documento
6. Envio por WhatsApp e E-mail
7. Historico de relatorios e envios

### Card 4 - Paginacao e Interface
1. Visita Tecnica
2. Biblioteca Agricola
3. Calendario
4. Ajustes visuais

### Card 5 - Recuperar senha
1. Nova pagina forgot-password
2. Estilizacao
3. Integracao com Login
4. JavaScript dedicado
5. Responsividade

### Card 6 - Perfil do usuario
1. Nova pagina views/profile.html
2. Estilizacao
3. Dados dinamicos no header
4. Integracao com dropdown
5. JavaScript da pagina
6. Responsividade

### Card 7 - Configuracoes
1. Nova pagina views/settings.html
2. Secoes de configuracao
3. Aplicacao global das preferencias
4. Conectar links em todas as paginas
5. Responsividade

### Card 8 - Upload/Preview de fotos em visitas
1. Area de upload no modal
2. Comportamento dos previews
3. Estrutura de dados da visita
4. Modo de edicao
5. Modo historico
6. Exibicao na linha do tempo
7. Lightbox
8. Alteracoes nos arquivos indicados
9. Responsividade

### Card 9 - Filtros avancados
1. Estado atual dos filtros
2. Design da area de filtros
3. Filtros da aba Visitas
4. Filtros da aba Operacoes
5. Filtros da aba Analise de Solo
6. Logica de filtragem
7. Feedback visual de filtros ativos
8. Responsividade dos filtros

## 5. Requisitos Funcionais
- REQ-F-001: executar os 9 cards FRONT-END na ordem do Trello, sem inversao.
- REQ-F-002: cumprir as etapas numeradas de cada card na ordem descrita.
- REQ-F-003: eliminar quebras de layout e scroll horizontal indevido.
- REQ-F-004: garantir sidebar responsiva sem sobrepor conteudo.
- REQ-F-005: remover confirm() nativo e usar modal reutilizavel Bootstrap.
- REQ-F-006: garantir feedback de sucesso/erro/aviso/info nas acoes criticas.
- REQ-F-007: implementar modulo de relatorios com geracao, persistencia e historico.
- REQ-F-008: implementar recuperar senha integrado ao login.
- REQ-F-009: implementar tela de perfil com dados dinamicos.
- REQ-F-010: implementar tela de configuracoes com preferencias globais.
- REQ-F-011: implementar upload/preview/remocao de fotos com persistencia local.
- REQ-F-012: implementar filtros avancados e paginacao de analise de solo.

## 6. Requisitos Nao Funcionais
- REQ-NF-001 Performance: interacoes de UI sem travamentos visiveis em desktop/mobile.
- REQ-NF-002 Reliability: erros mapeados devem gerar console.error + notificacao ao usuario.
- REQ-NF-003 Security: nenhuma mensagem exibe stack trace ou detalhe tecnico sensivel.
- REQ-NF-004 Observability: logs tecnicos preservados e notificacoes padronizadas por contexto.
- REQ-NF-005 Compatibility: funcionamento minimo em 1440/1024/768/480.
- REQ-NF-006 UX consistency: manter visual atual e design system do projeto.

## 7. Criterios de Aceite (BDD consolidado)
- AC-001 Given usuario em qualquer tela, When abrir em 480/768/1024/1440+, Then nao ha quebra de layout nem scroll lateral indevido.
- AC-002 Given acao destrutiva, When usuario acionar, Then sistema mostra modal de confirmacao.
- AC-003 Given falha de carregamento nos pontos mapeados, When erro ocorrer, Then usuario recebe notificacao clara e log tecnico permanece no console.
- AC-004 Given modulo de relatorios, When selecionar talhao/tipo e gerar, Then PDF e gerado, armazenado e registrado no historico.
- AC-005 Given busca/filtro sem retorno, When lista ficar vazia, Then sistema exibe feedback informativo e empty state.
- AC-006 Given upload invalido/excedido, When selecionar arquivo, Then sistema bloqueia e notifica erro imediatamente.
- AC-007 Given troca de ciclo no talhao, When alternar ciclo, Then sistema informa qual ciclo esta sendo visualizado.
- AC-008 Given telas novas (recuperar senha, perfil, configuracoes), When navegar pelos menus, Then fluxo esta integrado e responsivo.

## 8. Contratos de Dados e API (frontend)
### Inputs
- Formularios existentes + novos formularios (recuperar senha, perfil, configuracoes).
- Upload de imagens (JPG/PNG/WEBP e limites por card).
- Filtros por data (YYYY-MM-DD), texto e selects contextuais.

### Outputs
- Estado de UI atualizado.
- Notificacoes padronizadas.
- Persistencia local via localStorage para dados frontend aplicaveis.

### Validation rules
- accept no input file e orientacao; validacao final obrigatoria em JS.
- Filtros de data com logica De/Ate.
- Campos obrigatorios com notificacao agrupada quando varios vazios.

### Versioning/compatibility
- Nao quebrar contratos existentes em js/services/* e js/pages/*.

## 9. Riscos e Mitigacao
- RISK-001 Escopo grande (9 cards)
  Mitigation: entrega por marcos por card e validacao de aceite card a card.
  Owner: Frontend.
- RISK-002 Regressao visual por ajustes de responsividade
  Mitigation: checklist por breakpoint e teste manual dirigido.
  Owner: Frontend.
- RISK-003 Inconsistencia de mensagens entre modulos
  Mitigation: padronizacao central no notification-system.js.
  Owner: Frontend.
- RISK-004 Complexidade do PDF profissional
  Mitigation: decisao tecnica registrada no inicio do Card 3 e refinamento incremental.
  Owner: Frontend + Produto.
- RISK-005 Conflito entre filtros/paginacao
  Mitigation: funcao unica applyFilters por aba e reset de pagina ao mudar filtro.
  Owner: Frontend.

## 10. Delivery Plan
- Milestone 0: baseline tecnico e checklist de regressao.
- Milestone 1: Card 1 concluido e validado.
- Milestone 2: Card 2 concluido e validado.
- Milestone 3: Card 3 concluido e validado.
- Milestone 4: Card 4 concluido e validado.
- Milestone 5: Cards 5, 6 e 7 concluidos e integrados.
- Milestone 6: Card 8 concluido e validado.
- Milestone 7: Card 9 concluido e validado.
- Milestone 8: hardening final, testes regressivos e fechamento.

### Rollout strategy
- Entrega incremental por card, com validacao de aceite antes de avancar.

### Rollback strategy
- Reversao por card/commit em caso de quebra de aceite.

## 11. Arquivos principais mapeados
- dashboard.html
- index.html
- views/field-detail.html
- js/pages/dashboard.js
- js/pages/catalog.js
- js/pages/field-detail.js
- js/notification-system.js
- js/components/confirm-modal.js
- css/field-detail.css

## 12. Referencias tecnicas (Context7)
- Bootstrap 5.3: breakpoints, collapse, modal.
- MDN: input date, input file/accept, FileReader.readAsDataURL, localStorage JSON.

## 13. Assumptions
- A ordem de execucao obrigatoria e a ordem atual dos cards FRONT-END no Trello A FAZER.
- Como nao ha checklist formal nos cards, a ordem numerada do texto e tratada como sequencia mandataria.
- Onde o card nao explicita arquivo, sera feito discovery minimo no inicio do card sem extrapolar escopo.

## 14. Status de Execucao (2026-03-01)
- Card 1 - Responsividade: concluido.
- Card 2 - Notificacoes: concluido.
- Card 3 - Relatorios: concluido.
- Card 4 - Paginacao e Interface: concluido.
- Card 5 - Recuperar senha: concluido.
- Card 6 - Perfil do usuario: concluido.
- Card 7 - Configuracoes: concluido.
- Card 8 - Upload/Preview de fotos em visitas: concluido.
- Card 9 - Filtros avancados: concluido.
