# ADR-9 — TanStack Table, fixado na v8

**Data**: 2026-08-13 | **Status**: aceita

## Contexto

Cinco das catorze telas são listagem com busca, ordenação e paginação: Produtores,
Fazendas, Talhões, Biblioteca Agrícola e Relatórios. No sistema em Bootstrap cada uma
reimplementava isso à mão, e a paginação do Spring era remontada tela a tela.

O Rubatto pediu componentes melhores e mandou usar o catálogo 21st.dev, que é o que o
playbook da área já determina: buscar no catálogo antes de escrever do zero.

## Alternativas consideradas

1. **Tabela própria com `useState` e `useMemo`** — sem dependência, e para *uma* tela
   seria o certo. Para cinco, é reescrever ordenação, filtro e paginação cinco vezes,
   ou construir uma abstração própria — que é exatamente o que a lib já é, só que sem
   teste e sem documentação.
2. **Componente pronto do catálogo, colado** — rápido, mas o código do 21st.dev vem em
   Tailwind v3 (`animate-in`, `ring-offset-background`, `forwardRef`) e com tokens de
   outro projeto. Colar sem adaptar espalha um segundo sistema de design dentro do nosso.
3. **TanStack Table + o componente do catálogo como base, adaptado** — a lógica de
   tabela vem testada da lib, e a aparência vem dos nossos tokens.

## Decisão

TanStack Table **v8**, com o componente "Table with Filters" do 21st.dev servindo de
ponto de partida, adaptado em `src/components/TabelaDados.tsx`.

**Fixado na v8 de propósito.** O `npm install` sem versão trouxe a v9, que é reescrita:
usa `useTable` no lugar de `useReactTable` e tem API diferente. A v8 é contra a qual
estão escritos a documentação, o componente do catálogo e todo exemplo que se acha na
internet. Com um mês de prazo e a necessidade de o Rubatto conseguir se virar sozinho
depois, ecossistema vale mais que versão nova — mesma decisão que já tinha sido tomada
em TypeScript (5.9 em vez de 6).

## Consequências

- As cinco telas de listagem passam a consumir um componente só. O que muda entre elas
  é a definição de colunas, não a mecânica.
- Ganho de comportamento que o legado não tinha: **estado vazio distinguido**. "Não há
  registro nenhum" e "a busca não achou nada" são problemas diferentes e agora têm
  saídas diferentes — cadastrar versus limpar o filtro. Dar a mensagem errada faz o
  usuário achar que perdeu dados.
- Entram junto `@radix-ui/react-select` e as primitivas de tabela, ambas adaptadas aos
  tokens do projeto, não coladas.
- Bundle cresce. Mitigado no mesmo dia com code splitting por rota: a tabela (60 kB) só
  baixa em quem abre uma listagem, e o FullCalendar (196 kB) só no dashboard.
- 7 testes cobrindo busca, ordenação, os dois vazios, paginação e clique de linha.

## Condição de revisão

Quando a v9 tiver documentação e exemplos maduros, migrar vale a pena — o pacote já traz
um guia `migrate-v8-to-v9` embutido. Não durante o TCC.
