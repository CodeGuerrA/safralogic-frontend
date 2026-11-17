import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { encerrarCiclo, iniciarCiclo, listarCiclosDoTalhao } from '@/api/recursos'
import { ApiError } from '@/data/erro-da-api'
import { invalidarResultadosDaSafra } from '@/features/operacoes/invalidarOperacoes'

/** As safras do talhão. A chave é a da ficha: as contagens das abas não pedem de novo. */
export const safrasDoTalhaoOptions = (talhaoId: number) =>
  queryOptions({
    queryKey: ['ciclos', talhaoId] as const,
    queryFn: () => listarCiclosDoTalhao(talhaoId),
  })

export function useSafrasDoTalhao(talhaoId: number) {
  return useQuery(safrasDoTalhaoOptions(talhaoId))
}

/** Iniciar e encerrar mudam a lista e o que o resultado e o comparativo mostram: só terminam depois de buscar de novo. */
function atualizarSafras(queryClient: QueryClient, talhaoId: number) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: safrasDoTalhaoOptions(talhaoId).queryKey }),
    invalidarResultadosDaSafra(queryClient),
  ])
}

/** O servidor recusa com 422 a safra que começa no futuro (mais de 24 h adiante). */
export function inicioNoFuturo(error: unknown): boolean {
  return error instanceof ApiError && error.status === 422
}

/**
 * Inicia a safra do talhão no dia escolhido (AAAA-MM-DD). Só termina depois de a lista de safras e o
 * resultado serem buscados de novo, para o diálogo não fechar com a lista velha na tela.
 */
export function useIniciarSafra(talhaoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (startedOn: string) => iniciarCiclo(talhaoId, startedOn),
    onSuccess: () => atualizarSafras(queryClient, talhaoId),
  })
}

/**
 * Encerra a safra (a data de fim vira hoje no servidor). Encerrar muda o estado da safra e o que o
 * resultado e o comparativo mostram.
 */
export function useEncerrarSafra(talhaoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (safraId: number) => encerrarCiclo(safraId),
    onSuccess: () => atualizarSafras(queryClient, talhaoId),
  })
}
