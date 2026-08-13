# SafraLogic — Frontend

Interface web da plataforma de gestão agronômica SafraLogic: produtores → fazendas →
talhões, e no talhão o ciclo de safra com visitas técnicas, operações agrícolas e análise
de solo, além do assistente de IA e da geração de relatórios.

> **Migração em andamento.** Este repositório está sendo portado de HTML/Bootstrap/JS
> vanilla para React. O sistema anterior continua íntegro em [`legacy/`](legacy/) e serve
> de referência de contrato durante a migração — ele sai do repositório quando a última
> tela for portada.

## Stack

| | |
|---|---|
| Build | Vite 8 |
| UI | React 19 + TypeScript 5.9 |
| Estilo | Tailwind CSS 4 + componentes shadcn/ui adaptados |
| Estado de servidor | TanStack Query 5 |
| Tabelas | TanStack Table 8 |
| Formulários | React Hook Form + Zod |
| Animação | Motion (interação) + CSS (movimento ambiente) |
| Calendário | FullCalendar 6 |
| Testes | Vitest 4 + Testing Library |
| Lint / formato | oxlint + Prettier |

O porquê de cada escolha está em [`docs/adr/`](docs/adr/README.md).

## Como rodar

Requer **Node 20.19+ ou 22.12+** (Vite 8). Há um `.nvmrc` no projeto:

```bash
nvm use            # lê o .nvmrc
npm install
npm run dev        # http://localhost:5173
```

### Com o backend

O backend fica em [`safralogic-backend`](https://github.com/CodeGuerrA/safralogic-backend).

```bash
cd ../safralogic-backend
cp .env.example .env     # preencher as variáveis [OBRIGATÓRIA]
docker compose up -d
```

A API sobe em `http://localhost:8092/api/v1` — a porta é definida por `BACKEND_PORT` no
`.env` do backend, cujo padrão é **8092**. A porta do frontend importa: o
`SecurityConfig` do backend só libera as origens `5173`, `3000`, `5500` e `5501`. Em
qualquer outra, o navegador bloqueia tudo por CORS.

Para apontar para outro endereço, crie um `.env` aqui:

```
VITE_API_BASE_URL=http://localhost:8092/api/v1
```

### Sem o backend (modo demo)

Para navegar o sistema com dados de exemplo, sem subir o Spring:

```
http://localhost:5173/login?demo=1
```

Entre com qualquer usuário e senha. Desligue com `?demo=0`. O modo demo vive em
[`src/dev/demo.ts`](src/dev/demo.ts), só é carregado em desenvolvimento e **não entra no
bundle de produção**.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Type-check (`tsc -b`) e build de produção |
| `npm test` | Suíte de testes |
| `npm run test:watch` | Testes em modo contínuo |
| `npm run lint` | oxlint |
| `npm run format` | Prettier |
| `npm run api:types` | Gera os tipos a partir do OpenAPI do backend (exige backend no ar) |

## Estrutura

```
src/
  api/           camada HTTP: cliente, tokens, tipos e funções por recurso
  components/    ui/ (primitivas) + componentes compartilhados
  features/      por domínio (auth, ...)
  pages/         telas
  lib/           utilidades e formatadores
  dev/           modo demo — temporário, fora do build de produção
docs/adr/        registros de decisão de arquitetura
legacy/          sistema anterior em Bootstrap (referência; sai na entrega)
```

Regras de estilo e convenções em [`docs/PADROES.md`](docs/PADROES.md).

## Estado da migração

| Tela | Situação |
|---|---|
| Login | ✅ migrada |
| Agendamento (dashboard) | ✅ migrada |
| Produtores | ✅ migrada |
| Fazendas | ✅ migrada |
| Talhões | ✅ migrada |
| Detalhe de produtor / fazenda / talhão | ⏳ pendente |
| Biblioteca agrícola | ⏳ pendente |
| Documentação e relatórios | ⏳ pendente |
| Perfil e configurações | ⏳ pendente |
| Recuperar / definir senha | ⏳ pendente |

Rotas ainda não migradas exibem um aviso em vez de quebrar.
