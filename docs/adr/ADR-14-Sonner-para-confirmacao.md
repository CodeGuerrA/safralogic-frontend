# ADR-14 — Confirmação depois de salvar com o `sonner`

**Data**: 2026-10-05 | **Status**: aceita

## Contexto

O card UI-04 exige "confirmação após salvar": o produtor e o técnico leigos precisam ver que a
ação deu certo, com o mesmo verbo do botão ("Fazenda salva" depois de "Salvar fazenda"). Hoje o
app não tem nenhum aviso desse tipo: o modal fecha e a lista atualiza, e quem não conhece o
sistema não sabe se salvou.

O aviso precisa ser lido pelo leitor de tela sem tirar o foco de onde o usuário está, empilhar
quando várias ações acontecem seguidas e sumir sozinho.

## Alternativas consideradas

1. **Componente próprio com `role="status"`** — sem dependência, mas é a parte fácil. O difícil
   (fila de avisos, pausa ao passar o mouse ou focar, arrastar para dispensar no celular,
   animação de entrada e saída que não rouba o foco) seria reescrito à mão e testado por nós.
2. **Toast do Radix (`@radix-ui/react-toast`)** — mesma família das outras primitivas, mas exige
   montar viewport, fila e estado do zero; é praticamente a alternativa 1 com outra base.
3. **`sonner`** — é o aviso padrão do shadcn (ADR-5), já resolve fila, pausa, arrasto e região
   `aria-live` ("Notificações"), e é estilizado por classes, então segue os tokens da
   identidade sem CSS próprio.

## Decisão

`sonner`, com um único `<Toaster>` no topo do app. Mensagem com o verbo do botão no particípio
("Fazenda salva", "Operação excluída"). Erro **não** usa toast: continua embaixo do campo ou no
estado de erro da tela, onde diz como corrigir (critério do UI-03).

Escolha do Rubatto em 05/10/2026, entre as alternativas 1 e 3.

## Consequências

- Uma dependência a mais.
- Toda mutação bem-sucedida passa a chamar `toast.success`; o teste da tela verifica a mensagem.

## Condição de revisão

Se o shadcn trocar o aviso padrão, ou se o `sonner` deixar de anunciar no leitor de tela.
