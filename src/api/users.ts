import { api } from './client'

export interface TrocarSenhaPayload {
  currentPassword: string
  newPassword: string
  confirmationPassword: string
}

/**
 * Troca de e-mail em duas etapas: o pedido (com a senha atual) guarda o e-mail novo como pendente e
 * manda um link ao endereço novo; o e-mail só muda quando o dono abre esse link. O `id` é o do
 * próprio usuário logado (o `sub` do token); o servidor recusa outro, inclusive de DEV.
 */
export interface TrocaDeEmailPendente {
  readonly pendingEmail: string
  /** Quando o link enviado deixa de valer (ISO 8601, UTC). */
  readonly expiresAt: string
}

export async function pedirTrocaDeEmail(
  userId: string,
  dados: { readonly newEmail: string; readonly currentPassword: string },
): Promise<TrocaDeEmailPendente> {
  return api.post<TrocaDeEmailPendente>(`/users/${userId}/email-change`, dados)
}

/** `null` quando não há troca aguardando confirmação (o servidor responde 204). */
export async function buscarTrocaDeEmailPendente(
  userId: string,
): Promise<TrocaDeEmailPendente | null> {
  return api.get<TrocaDeEmailPendente | null>(`/users/${userId}/email-change`)
}

export async function cancelarTrocaDeEmail(userId: string): Promise<void> {
  await api.del(`/users/${userId}/email-change`)
}

/** Rota pública: quem abre o link do e-mail pode estar sem sessão; a prova é o token. */
export async function confirmarTrocaDeEmail(token: string): Promise<void> {
  await api.post('/users/email-change/confirm', { token })
}

/** Rota pública: o link do aviso enviado ao e-mail antigo cancela o pedido. */
export async function cancelarTrocaDeEmailPeloLink(token: string): Promise<void> {
  await api.post('/users/email-change/cancel', { token })
}

/** PATCH, não PUT: valida a senha atual — diferente do /set-password público do legado. */
export async function trocarSenha(userId: string, dados: TrocarSenhaPayload): Promise<void> {
  await api.patch(`/users/${userId}/password`, dados)
}
