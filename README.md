# SafraLogic Frontend

Frontend web do projeto SafraLogic (prototipo funcional), construido com HTML, CSS, Bootstrap 5 e JavaScript vanilla.

## Visao geral

Este repositorio contem:
- fluxo de autenticacao (login e recuperar senha)
- dashboard e navegacao lateral
- modulos de produtores, propriedades e talhoes
- detalhe de talhao com visitas, operacoes e analise de solo
- modulo de documentacao e relatorios
- telas de perfil e configuracoes
- notificacoes padronizadas e modal de confirmacao
- backend mockado via `localStorage`

## Stack

- HTML5
- CSS3
- Bootstrap 5.3
- JavaScript (vanilla)
- Font Awesome

## Como rodar localmente

1. Clone o repositorio:
```bash
git clone https://github.com/CodeGuerrA/safralogic-frontend.git
cd safralogic-frontend
```

2. Abra pelo navegador:
- opcao simples: abrir `index.html`
- opcao recomendada: usar servidor local estatico (ex.: Live Server)

3. Login:
- usuario e senha sao validados no frontend mockado
- o app utiliza `MockBackend` com persistencia em `localStorage`

## Estrutura principal

```text
.
|-- index.html
|-- dashboard.html
|-- forgot-password.html
|-- css/
|-- js/
|   |-- services/
|   |   |-- api-client.js
|   |   `-- mock-backend.js
|   `-- pages/
|-- views/
|-- assets/
`-- docs/
```

## Modulos implementados

- Responsividade geral (desktop/tablet/mobile)
- Notificacoes e confirmacoes padronizadas
- Relatorios (geracao, historico e reenvio no contexto frontend)
- Paginacao e padronizacao de interface
- Recuperar senha
- Perfil do usuario
- Configuracoes
- Upload/preview de fotos em visitas tecnicas (com lightbox)
- Filtros avancados (visitas, operacoes, analise de solo)

## Qualidade e validacao tecnica

Checklist tecnico rapido executado:
- sintaxe JS (`node --check`) nos arquivos alterados
- ausencia de `confirm()` nativo na base
- verificacao de existencia das paginas principais

Detalhes em:
- `docs/regression-checklist-quick.md`
- `docs/final-delivery-summary.md`

## Observacoes importantes

- Este frontend roda com backend mockado por padrao (`ApiClient.USE_MOCK = true`).
- Para integrar backend real, ajustar `js/services/api-client.js`.
- Alguns fluxos que dependem de backend real (ex.: envio real de email) permanecem simulados.

## Documentacao adicional

- Plano de implementacao: `docs/frontend-implementation-plan.md`
- Checklist regressivo rapido: `docs/regression-checklist-quick.md`
- Resumo final de entrega: `docs/final-delivery-summary.md`
