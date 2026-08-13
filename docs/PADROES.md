# Padrões do frontend

Substitui o `FRONTEND_STANDARDS.md` do sistema anterior, que documentava um mundo que não
existe mais: IIFE, ES5, `var` obrigatório, proibição de arrow function e exportação via
`window`. Nada daquilo sobrevive ao React — por isso este documento foi reescrito, não
atualizado.

## Camada de API

**Toda chamada HTTP vive em `src/api/`.** `fetch` espalhado em componente é o anti-padrão
número um: impossibilita tratar erro e carregamento de forma única e transforma troca de
API em caça ao tesouro.

- `client.ts` — cliente HTTP. Contém o interceptor de 401 com **fila de refresh**, portado
  do sistema anterior: quando várias requisições tomam 401 ao mesmo tempo, só uma dispara
  a renovação e as demais esperam o resultado. Sem isso, N requisições fazem N refreshes e
  o Keycloak invalida o token no meio do caminho.
- `tipos.ts` — tipos do domínio.
- `recursos.ts` — funções por recurso, com o mapeamento entre os nomes do backend e os da
  UI (ex.: `identification` → `name`, `farmId` → `propertyId`).

**Antes de escrever um mapeamento, leia o DTO em `safralogic-backend`.** Já economizou
trabalho: a fazenda entrega `fieldCount` pronto, e havia código de contagem sendo escrito
no cliente à toa.

## Estado

- **Servidor**: TanStack Query. Chave por recurso, `invalidateQueries` após mutação.
- **UI**: `useState` local. Contexto só quando o prop drilling doer de verdade.
- O backend é REST puro e não devolve objeto aninhado. Relacionamento se resolve com
  `useQueries` em paralelo + `useMemo` montando um `Map` — nunca uma requisição por linha.

## Os quatro estados de tela

Toda tela que busca dado implementa **carregando, erro, vazio e sucesso**. Não é
recomendação: tela branca enquanto carrega é o principal defeito do sistema anterior.

E "vazio" são **dois** estados diferentes:

| Situação | Mensagem | Ação oferecida |
|---|---|---|
| Nunca houve registro | "Nenhum produtor cadastrado" | Cadastrar o primeiro |
| A busca não achou | "Nada encontrado para X" | Limpar a busca |

Dar a mensagem errada faz o usuário achar que perdeu dados. `TabelaDados` já trata os dois.

## Estilo

- **Só tokens.** Cor literal (`#3B82F6`, `bg-blue-500`) não entra em componente. A paleta
  vive no `:root` de `src/index.css`. Foi isso que permitiu trocar o sistema inteiro de
  azul para verde mexendo em um bloco.
- **Contraste se mede.** Antes de aprovar uma cor de texto, calcular a razão contra o
  fundo. O mínimo é 4,5:1 (WCAG AA) para texto normal. Duas cores já foram reprovadas
  nessa conta neste projeto.
- **Cor de informação ≠ cor de marca.** Os tipos de operação usam a paleta `--op-*`,
  independente de `--primary`, porque no calendário a cor distingue categorias. Quando a
  marca virou verde, três tipos de operação teriam ficado da mesma cor.

## Animação

Regra do [ADR-8](adr/ADR-8-Motion-para-animacao.md):

- **Motion** para o que reage ao usuário ou ao ciclo de vida do React: entrada, saída de
  modal, hover, transição de rota, reordenação de lista.
- **CSS** para movimento ambiente e contínuo: halos, pulsação de esqueleto, feixes.
  Anima no compositor, não custa JavaScript e não é interrompido por re-render.

Tudo respeita `prefers-reduced-motion` — via `useReducedMotion()` no Motion e via a media
query global no `index.css`.

**Movimento que informa, não que enfeita.** É um sistema de uso diário: animação chamativa
encanta na primeira vez e irrita na quinta. A abertura do login, por exemplo, roda uma vez
por sessão.

## Acessibilidade

- Todo input com `<label>` real associado.
- Foco visível — nunca remover `outline` sem repor.
- Erro de campo com `aria-invalid` e `aria-describedby` apontando para a mensagem.
- Botão só com ícone precisa de `aria-label`.
- Componentes interativos complexos (menu, diálogo, select) vêm do Radix, que já traz
  foco preso, navegação por teclado e ARIA.

## Testes

Testar **lógica**, não renderização. "Renderiza sem quebrar" testa o React, não o produto.

Vale teste: validação de formulário, condicional de exibição, transformação de dado,
mapeamento de DTO, e o interceptor de 401 concorrente.

Preferir teste de componente a inspeção manual no navegador: é determinístico, roda em
segundos e fica como regressão.

**Armadilha conhecida:** `mockResolvedValue` com um único `Response` quebra a partir da
segunda chamada — o corpo de um `Response` só pode ser lido uma vez. Usar
`mockImplementation(async () => ...)`.

## Componentes

- Antes de escrever do zero, procurar no catálogo 21st.dev. Mas **adaptar, nunca colar**:
  o catálogo vem em Tailwind v3, com `forwardRef` e tokens de outro projeto.
- Componente pequeno, nome honesto. Se o mesmo bloco aparecer pela terceira vez, extrair
  (foi assim que nasceram `TabelaDados` e `EstadoErro`).
- Nomes de domínio em português, como o resto do sistema.
