import { api } from './client'

export interface TrocarSenhaPayload {
  currentPassword: string
  newPassword: string
  confirmationPassword: string
}

/** PATCH, não PUT: valida a senha atual — diferente do /set-password público do legado. */
export async function trocarSenha(userId: string, dados: TrocarSenhaPayload): Promise<void> {
  await api.patch(`/users/${userId}/password`, dados)
}
