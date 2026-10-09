# Telas públicas: login, recuperar, redefinir e definir senha

O login foi desenhado na rodada de agosto (foto do milho, abertura que roda uma vez por sessão) e
não fazia parte do protótipo: a composição ficou. Saiu o que o piso de qualidade do impeccable
(`craft-floor.md`) reprova.

## Antes e depois

| Tela | Antes 1366 | Depois 1366 | Antes 390 | Depois 390 |
|---|---|---|---|---|
| login | ![](antes/login-1366.jpg) | ![](depois/login-1366.jpg) | ![](antes/login-390.jpg) | ![](depois/login-390.jpg) |
| recuperar-senha | ![](antes/recuperar-senha-1366.jpg) | ![](depois/recuperar-senha-1366.jpg) | ![](antes/recuperar-senha-390.jpg) | ![](depois/recuperar-senha-390.jpg) |
| redefinir-senha | ![](antes/redefinir-senha-1366.jpg) | ![](depois/redefinir-senha-1366.jpg) | ![](antes/redefinir-senha-390.jpg) | ![](depois/redefinir-senha-390.jpg) |
| definir-senha | ![](antes/definir-senha-1366.jpg) | ![](depois/definir-senha-1366.jpg) | ![](antes/definir-senha-390.jpg) | ![](depois/definir-senha-390.jpg) |

## O que mudou

| Ponto | Como ficou | Evidência |
|---|---|---|
| Antipadrões | Saíram o título com gradiente (o último achado do detector), o rótulo "PORTAL DO AGRÔNOMO" em caixa alta acima do título, o brilho e os feixes que animavam a borda do cartão o tempo todo, a trama decorativa e a seta no botão | `cli.js detect`: 0 achados no `src/` inteiro |
| Texto para leigo | "Entrar no SafraLogic" (era "Bem-vindo de volta"), "Use o usuário e a senha que você recebeu", "Esqueci minha senha" (era "Recuperar senha?"), botão "Entrar" | `LoginPage.test.tsx` |
| Erros dizem como corrigir | "Digite os 6 números do código que chegou no seu e-mail"; "Não há conta com esse e-mail. Confira se digitou o mesmo do cadastro"; servidor fora do ar sem falar em "backend" | testes das quatro telas |
| Uma regra, um lugar | E-mail, senha forte, confirmação e "senhas diferentes" em `src/lib/validacoes.ts`, usados pelas telas de senha e pelo perfil (antes copiados em três arquivos) | `tsc`, testes |
| Lint | A abertura com animação reduzida virou valor calculado (era `setState` dentro de efeito): o oxlint ficou com 1 aviso, do TanStack Table | `npm run lint` |
| AA e UI-02 | Sem violação; sem falha nas 9 larguras | `e2e/` |

A redefinição por código continua aceitando 6 caracteres: é a regra do backend para esse fluxo
(`ResetPasswordRequest`), diferente da senha definitiva (8, com símbolos).
