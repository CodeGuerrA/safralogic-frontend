import { api } from './client'

export interface TrocarSenhaPayload {
  currentPassword: string
  newPassword: string
  confirmationPassword: string
}

/**
 * Troca de e-mail em duas etapas: o pedido (com a senha atual) guarda o e-mail novo como pendente e
 * manda um link a CADA endereço, o novo e o atual; o e-mail só muda quando os dois confirmam, em
 * qualquer ordem (OWASP, conta sem MFA). O `id` é o do próprio usuário logado (o `sub` do token); o
 * servidor recusa outro, inclusive de DEV.
 */
export interface TrocaDeEmailPendente {
  readonly pendingEmail: string
  /** Quando os links enviados deixam de valer (ISO 8601, UTC). */
  readonly expiresAt: string
  /** O dono do endereço novo já confirmou. */
  readonly newAddressConfirmed: boolean
  /** O dono do endereço atual já confirmou. */
  readonly currentAddressConfirmed: boolean
}

/** O que o link de confirmação fez: marcou um dos endereços ou concluiu a troca. */
export interface ResultadoDaConfirmacao {
  readonly status: 'COMPLETED' | 'WAITING_OTHER_ADDRESS'
  /** Só em COMPLETED: falso quando as sessões da conta não puderam ser encerradas. */
  readonly sessionsEnded: boolean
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
export async function confirmarTrocaDeEmail(token: string): Promise<ResultadoDaConfirmacao> {
  return api.post<ResultadoDaConfirmacao>('/users/email-change/confirm', { token })
}

/** Rota pública: o "não fui eu" do e-mail enviado ao endereço atual cancela o pedido. */
export async function cancelarTrocaDeEmailPeloLink(token: string): Promise<void> {
  await api.post('/users/email-change/cancel', { token })
}

/** PATCH, não PUT: valida a senha atual — diferente do /set-password público do legado. */
export async function trocarSenha(userId: string, dados: TrocarSenhaPayload): Promise<void> {
  await api.patch(`/users/${userId}/password`, dados)
}
