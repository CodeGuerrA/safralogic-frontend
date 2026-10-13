import { z } from 'zod'

/** Regra do backend (UserSetPasswordRequest, ChangePasswordRequest): maiúscula, minúscula, número, especial, 8+. */
const REGEX_SENHA_FORTE =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

export const campoEmail = () =>
  z
    .string()
    .trim()
    .min(1, 'Digite o seu e-mail.')
    .pipe(
      z.email('Confira o e-mail: precisa ter @ e o domínio, como nome@fazenda.com.br.'),
    )

export const campoSenhaForte = () =>
  z
    .string()
    .min(8, 'Use pelo menos 8 caracteres.')
    .regex(
      REGEX_SENHA_FORTE,
      'Use letra maiúscula, minúscula, número e um destes símbolos: @ $ ! % * ? &',
    )

export const campoConfirmacaoSenha = () =>
  z.string().min(1, 'Digite a nova senha de novo, para conferir.')

/** Para o `.refine(senhasConferem, SENHAS_DIFERENTES)` dos formulários de senha nova. */
export const senhasConferem = (dados: { newPassword: string; confirmarSenha: string }) =>
  dados.newPassword === dados.confirmarSenha

export const SENHAS_DIFERENTES = {
  message: 'As duas senhas novas estão diferentes. Digite igual nos dois campos.',
  path: ['confirmarSenha'],
}
