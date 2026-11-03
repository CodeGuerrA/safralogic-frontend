# Meu perfil (formulário)

Referências: [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#formulario).

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/perfil-1366.jpg) | ![](antes/perfil-390.jpg) |
| Depois | ![](depois/perfil-1366.jpg) | ![](depois/perfil-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | Dois formulários independentes: o botão só fica verde no que tem alteração ("Salvar e-mail" ou "Trocar senha"); sem nada digitado, os dois são neutros. Antes eram dois botões verdes | `PerfilPage.test.tsx` |
| Confirmação após salvar | "E-mail salvo" e "Senha trocada" no aviso (ADR-14); erro do servidor continua no formulário | `PerfilPage.test.tsx` |
| Erros dizem como corrigir | "Digite a senha que você usa hoje", "As duas senhas novas estão diferentes. Digite igual nos dois campos", "Use pelo menos 8 caracteres" | `PerfilPage.test.tsx` |
| Sem repetição | O cartão com nome, papel e e-mail saiu: o nome vai no cabeçalho ("Guilherme Rubatto, agrônomo") e o e-mail está no campo | print |
| AA e UI-02 | Sem violação; sem falha nas 9 larguras | `e2e/` |

## Revisão de 03/11/2026: superfície

E-mail e Senha numa superfície só, cada formulário com a sua faixa de título e separado por filete. Commit `59f9d7f`.
