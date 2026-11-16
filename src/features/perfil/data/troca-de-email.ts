import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import type { UseMutationOptions } from '@tanstack/react-query'
import {
  buscarTrocaDeEmailPendente,
  cancelarTrocaDeEmail,
  cancelarTrocaDeEmailPeloLink,
  confirmarTrocaDeEmail,
} from '@/api/users'

import type { TrocaDeEmailPendente } from '@/api/users'

export type { ResultadoDaConfirmacao, TrocaDeEmailPendente } from '@/api/users'
export { ApiError } from '@/api/client'

/** Pedido de troca de e-mail aguardando confirmação (`null` quando não há). */
export const trocaDeEmailPendenteOptions = (userId: string) =>
  queryOptions({
    queryKey: ['troca-de-email', userId] as const,
    queryFn: () => buscarTrocaDeEmailPendente(userId),
    enabled: userId !== '',
  })

/** Guarda no cache o pedido que o servidor acabou de aceitar, para a caixa mostrá-lo sem nova consulta. */
export function useGuardarTrocaPendente(userId: string) {
  const queryClient = useQueryClient()
  return (pedido: TrocaDeEmailPendente) =>
    queryClient.setQueryData(trocaDeEmailPendenteOptions(userId).queryKey, pedido)
}

/** Cancela o pedido pela tela do perfil e já limpa o pedido pendente do cache. */
export function useCancelarTrocaDeEmail(
  userId: string,
  opcoes: Pick<UseMutationOptions<void, Error, void>, 'onSuccess' | 'onError'> = {},
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => cancelarTrocaDeEmail(userId),
    onSuccess: (...argumentos) => {
      queryClient.setQueryData(trocaDeEmailPendenteOptions(userId).queryKey, null)
      return opcoes.onSuccess?.(...argumentos)
    },
    onError: opcoes.onError,
  })
}

/** Link do e-mail novo e do atual: confirma a troca (rota pública, a prova é o token). */
export function useConfirmarTrocaDeEmail() {
  return useMutation({ mutationFn: (token: string) => confirmarTrocaDeEmail(token) })
}

/** "Não fui eu", no link do e-mail atual: cancela o pedido. */
export function useCancelarTrocaDeEmailPeloLink() {
  return useMutation({ mutationFn: (token: string) => cancelarTrocaDeEmailPeloLink(token) })
}
