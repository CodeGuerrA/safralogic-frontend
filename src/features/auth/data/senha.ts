import { useMutation } from '@tanstack/react-query'
import { definirSenhaPermanente, forgotPassword, resetPassword } from '@/api/auth'

/** O erro que a API devolve, para a página decidir a mensagem sem importar a camada api. */
export { ApiError } from '@/api/client'

/** Pede o código de recuperação por e-mail (tela "Esqueci a senha"). */
export function useRecuperarSenha() {
  return useMutation({ mutationFn: (email: string) => forgotPassword(email) })
}

export interface DadosDeRedefinicao {
  readonly email: string
  readonly code: string
  readonly newPassword: string
}

/** Troca a senha com o código recebido por e-mail. */
export function useRedefinirSenha() {
  return useMutation({
    mutationFn: ({ email, code, newPassword }: DadosDeRedefinicao) =>
      resetPassword(email, code, newPassword),
  })
}

export interface DadosDaSenhaPermanente {
  readonly userId: string
  readonly temporaryPassword: string
  readonly newPassword: string
}

/** Primeiro acesso: troca a senha temporária pela definitiva. */
export function useDefinirSenhaPermanente() {
  return useMutation({
    mutationFn: ({ userId, temporaryPassword, newPassword }: DadosDaSenhaPermanente) =>
      definirSenhaPermanente(userId, temporaryPassword, newPassword),
  })
}
