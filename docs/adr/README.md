# Registros de Decisão de Arquitetura (ADR)

Cada arquivo aqui documenta uma decisão técnica que ficaria cara de reverter depois.
O formato é sempre o mesmo: **contexto**, **alternativas consideradas** (com o porquê da
recusa), **decisão**, **consequências** e **condição de revisão**.

O valor de um ADR não está na decisão em si — está nas alternativas recusadas. Sem isso,
daqui a seis meses ninguém sabe se aquilo foi pensado ou foi acidente.

| # | Decisão | Resumo |
|---|---|---|
| [1](ADR-1-React-Vite-TypeScript.md) | React + Vite + TypeScript | Sai o Bootstrap/JS vanilla. TS entra porque o backend publica OpenAPI e sem tipagem esse contrato não é aproveitável |
| [2](ADR-2-Tipos-gerados-do-OpenAPI.md) | Tipos gerados do OpenAPI | Divergir de DTO passa a quebrar o build, não a tela |
| [3](ADR-3-SPA-elimina-Service-Worker.md) | SPA elimina o Service Worker da IA | O SW existia só porque navegar entre páginas HTML matava o stream SSE |
| [4](ADR-4-TanStack-Query.md) | TanStack Query | Cache, loading, erro e refetch deixam de ser reescritos por tela |
| [5](ADR-5-shadcn-ui-e-Tailwind.md) | shadcn/ui + Tailwind | Componentes no repositório, acessibilidade vinda do Radix |
| [6](ADR-6-React-Hook-Form-e-Zod.md) | React Hook Form + Zod | Formulários de 25+ campos e validação da resposta da API |
| [7](ADR-7-Token-em-sessionStorage.md) | Token em `sessionStorage` | Decisão herdada e reafirmada; reduz a janela de exposição a XSS |
| [8](ADR-8-Motion-para-animacao.md) | Motion para interação, CSS para ambiente | Movimento que reage ao usuário em JS; movimento contínuo em CSS |
| [9](ADR-9-TanStack-Table-v8.md) | TanStack Table, fixado na v8 | Cinco telas de listagem com um componente; v9 é reescrita sem ecossistema |
| [10](ADR-10-Streaming-SSE-sem-biblioteca.md) | Streaming SSE sem biblioteca externa | `postStream` mora em `client.ts` pra reusar a fila de refresh de 401, privada do módulo |
| [11](ADR-11-Markdown-sem-innerHTML.md) | Markdown do assistente sem `innerHTML` | Corrige XSS armazenado do legado (histórico relido do localStorage e re-renderizado) |
| [12](ADR-12-Relatorios-metadado-antes-do-PDF.md) | Relatórios: metadado antes do PDF, envio sem log real | `POST /reports/generate` nunca devolve bytes; o "log de envio" do legado sempre dava 404 |
| [13](ADR-13-Clima-veredito-nao-painel.md) | Clima é veredito no formulário de operação, não painel | Corrige entendimento de escopo — não existe painel de clima no domínio real |
| [14](ADR-14-Sonner-para-confirmacao.md) | `sonner` para confirmação após salvar | Aviso padrão do shadcn; erro continua embaixo do campo, não em toast |

## Decisões recorrentes que aparecem em vários ADRs

**Ecossistema vale mais que versão nova.** Aconteceu três vezes: TypeScript fixado em 5.9
(a 6 quebra o `openapi-typescript`), TanStack Table fixado na v8 (a v9 tem API diferente e
nenhum exemplo público), e Vitest atualizado para a 4 (a 2 arrastava um Vite vulnerável).
O critério é sempre o mesmo: com prazo curto, a versão contra a qual a documentação foi
escrita custa menos que a versão mais recente.

**Contraste é medido, não estimado.** Duas cores foram trocadas por reprovarem no WCAG AA
em medição — não por gosto. O verde de ação `#059669` dava 3,77:1 com texto branco e virou
`#047857` (5,48:1).
