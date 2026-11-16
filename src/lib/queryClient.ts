import { MutationCache, QueryClient } from '@tanstack/react-query'
import { CHAVE_CONTAGEM } from '@/features/alertas/useAlertas'

/**
 * O cliente de consultas do portal. O `MutationCache` é global: depois de qualquer gravação que dá certo
 * (operação lançada, laudo enviado, talhão salvo), o número do sino é pedido de novo. O servidor gera o
 * alerta na hora em que a contagem é lida, então o aviso aparece sem esperar o minuto da próxima conferência
 * e sem mexer em cada formulário.
 *
 * O retorno do `onSuccess` do cache NÃO é devolvido: o TanStack Query espera a promessa terminar antes de
 * seguir com a gravação, e a conferência do sino não pode atrasar quem salvou.
 */
export function criarQueryClient() {
  const client: QueryClient = new QueryClient({
    mutationCache: new MutationCache({
      onSuccess: () => {
        void client.invalidateQueries({ queryKey: CHAVE_CONTAGEM })
      },
    }),
    defaultOptions: {
      queries: {
        // Dado agronômico não muda a cada segundo; 30s evita refetch em toda navegação.
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  })
  return client
}
