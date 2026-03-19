# SafraLogic Frontend

Frontend web do projeto SafraLogic (protótipo funcional), construído com HTML, CSS, Bootstrap 5 e JavaScript vanilla.

## Visão geral

Este repositório contém:
- fluxo de autenticação (login e recuperar senha)
- dashboard e navegação lateral
- módulos de produtores, propriedades e talhões
- detalhe de talhão com visitas, operações e análise de solo
- módulo de documentação e relatórios
- telas de perfil e configurações
- notificações padronizadas e modal de confirmação
- backend mockado via `localStorage`

## Stack

- HTML5
- CSS3
- Bootstrap 5.3
- JavaScript (vanilla)
- Font Awesome

## Como rodar localmente

1. Clone o repositório:
```bash
git clone https://github.com/CodeGuerrA/safralogic-frontend.git
cd safralogic-frontend
```

2. Abra pelo navegador:
- opção simples: abrir `index.html`
- opção recomendada: usar servidor local estático (ex.: `python3 -m http.server 8088`)

3. Login:
- usuário e senha são validados no frontend mockado
- o app utiliza `MockBackend` com persistência em `localStorage`

## Estrutura principal

```text
.
├── index.html
├── dashboard.html
├── forgot-password.html
├── css/
├── js/
│   ├── services/
│   │   ├── api-client.js
│   │   └── mock-backend.js
│   └── pages/
├── views/
├── assets/
└── docs/
```

## Módulos implementados

- Responsividade geral (desktop/tablet/mobile)
- Notificações e confirmações padronizadas
- Relatórios (geração, histórico e reenvio no contexto frontend)
- Paginação e padronização de interface
- Recuperar senha
- Perfil do usuário
- Configurações
- Upload/preview de fotos em visitas técnicas (com lightbox)
- Filtros avançados (visitas, operações, análise de solo)

## Qualidade e validação técnica

Checklist técnico rápido executado:
- sintaxe JS (`node --check`) nos arquivos alterados
- ausência de `confirm()` nativo na base
- verificação de existência das páginas principais

Detalhes em:
- `docs/regression-checklist-quick.md`
- `docs/final-delivery-summary.md`

## Observações importantes

- Este frontend roda com backend mockado por padrão (`ApiClient.USE_MOCK = true`).
- Para integrar backend real, ajustar `js/services/api-client.js`.
- Alguns fluxos que dependem de backend real (ex.: envio real de e-mail) permanecem simulados.

## Documentação adicional

- Plano de implementação: `docs/frontend-implementation-plan.md`
- Checklist regressivo rápido: `docs/regression-checklist-quick.md`
- Resumo final de entrega: `docs/final-delivery-summary.md`

## Changelog recente

### 2026-03-19
- **fix(layout):** toolbar das abas Visitas, Manejo e Análise de Solo mantém busca + filtro + botão na mesma linha (desktop/tablet/mobile)
- **fix(i18n):** revisão completa de acentuação PT-BR em todos os arquivos HTML e JS (settings, profile, reports, forgot-password, field-detail e serviços)
