import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  contarAlertasNaoLidos,
  listarAlertas,
  marcarAlertaComoLido,
  marcarTodosAlertasComoLidos,
} from '@/api/recursos'

export const CHAVE_ALERTAS = ['alertas'] as const

/**
 * De quanto em quanto tempo o número do sino é conferido. Um minuto: o servidor só gera alertas
 * uma vez por dia (6h), então o que muda no meio do dia é quem lê e quem resolve; não precisa
 * de mais rápido. O TanStack Query pausa o intervalo quando a aba está em segundo plano.
 */
export const INTERVALO_CONTAGEM_MS = 60_000

export function useContagemDeAlertas() {
  return useQuery({
    queryKey: [...CHAVE_ALERTAS, 'contagem'],
    queryFn: contarAlertasNaoLidos,
    refetchInterval: INTERVALO_CONTAGEM_MS,
    // Ao voltar para a aba, confere logo (a contagem é uma consulta barata).
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  })
}

export function useListaDeAlertas(pagina: number, incluirResolvidos: boolean, ativo = true) {
  return useQuery({
    queryKey: [...CHAVE_ALERTAS, 'lista', pagina, incluirResolvidos],
    queryFn: () => listarAlertas(pagina, incluirResolvidos),
    enabled: ativo,
    // Ao abrir, mostra o que já tinha e atualiza por baixo: o servidor tira da lista o que se resolveu.
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
}

export function useMarcarAlertaComoLido() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: marcarAlertaComoLido,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_ALERTAS }),
  })
}

export function useMarcarTodosComoLidos() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: marcarTodosAlertasComoLidos,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_ALERTAS }),
  })
}
