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

2. Suba o backend real (obrigatório — veja "Observações importantes"):
```bash
cd ../safralogic-backend
docker compose up -d
```

3. Sirva o frontend em uma porta liberada no CORS do backend:
- opção recomendada: Live Server do VS Code (já fixado na porta `5501` em `.vscode/settings.json`)
- alternativa: `python3 -m http.server 5500`

> ⚠️ **A porta importa.** O backend só aceita as origens `5173`, `3000`, `5500`, `5501`
> (`SecurityConfig.corsConfigurationSource`). Em qualquer outra porta o navegador
> bloqueia todas as requisições por CORS e a tela fica vazia.
> Abrir o `index.html` direto (`file://`) também não funciona pelo mesmo motivo.

4. Login:
- as credenciais são validadas pelo backend via Keycloak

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

- Este frontend está **ligado ao backend real** (`ApiClient.USE_MOCK = false` em
  `js/services/api-client.js`), apontando para `http://localhost:8082/api/v1`.
  Sem o backend de pé, nenhuma tela carrega dados.
- O `MockBackend` continua no repositório e pode ser reativado trocando
  `USE_MOCK` para `true` em `js/services/api-client.js`.
- Alguns fluxos que dependem de infraestrutura externa (ex.: envio real de e-mail)
  exigem as credenciais SMTP configuradas no `.env` do backend.

## Documentação adicional

- Plano de implementação: `docs/frontend-implementation-plan.md`
- Checklist regressivo rápido: `docs/regression-checklist-quick.md`
- Resumo final de entrega: `docs/final-delivery-summary.md`

## Changelog recente

### 2026-03-19
- **fix(layout):** toolbar das abas Visitas, Manejo e Análise de Solo mantém busca + filtro + botão na mesma linha (desktop/tablet/mobile)
- **fix(i18n):** revisão completa de acentuação PT-BR em todos os arquivos HTML e JS (settings, profile, reports, forgot-password, field-detail e serviços)
