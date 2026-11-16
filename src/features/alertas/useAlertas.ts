import { useEffect } from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  contarAlertasNaoLidos,
  listarAlertas,
  marcarAlertaComoLido,
  marcarTodosAlertasComoLidos,
} from '@/api/recursos'
import type { Alerta } from '@/api/tipos'

export const CHAVE_ALERTAS = ['alertas'] as const
export const CHAVE_CONTAGEM = [...CHAVE_ALERTAS, 'contagem'] as const

/**
 * De quanto em quanto tempo o número do sino é conferido. Um minuto: o servidor gera o atraso e o laudo
 * vencido na hora em que a contagem é lida, e o clima de hora em hora; depois de qualquer gravação a
 * contagem já é pedida de novo (lib/queryClient.ts). O TanStack Query pausa o intervalo quando a aba
 * está em segundo plano.
 */
export const INTERVALO_CONTAGEM_MS = 60_000

export function useContagemDeAlertas() {
  return useQuery({
    queryKey: CHAVE_CONTAGEM,
    queryFn: contarAlertasNaoLidos,
    refetchInterval: INTERVALO_CONTAGEM_MS,
    // Ao voltar para a aba, confere logo (a contagem é uma consulta barata).
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  })
}

/**
 * Há alerta para ler? O número do sino é a fonte, mas a lista que acabou de chegar também diz: se ela
 * traz um aberto e não lido, o botão de ler tudo não pode ficar desligado só porque a contagem
 * (que se atualiza de minuto em minuto) ainda não percebeu.
 */
export function haAlertaNaoLido(contagem: number | undefined, itens: readonly Alerta[]) {
  return (contagem ?? 0) > 0 || itens.some((a) => !a.read && !a.resolved)
}

export function useListaDeAlertas(
  pagina: number,
  incluirResolvidos: boolean,
  ativo = true,
) {
  const queryClient = useQueryClient()
  const consulta = useQuery({
    queryKey: [...CHAVE_ALERTAS, 'lista', pagina, incluirResolvidos],
    queryFn: () => listarAlertas(pagina, incluirResolvidos),
    enabled: ativo,
    // Ao abrir, mostra o que já tinha e atualiza por baixo: o servidor tira da lista o que se resolveu.
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
  // O servidor reconcilia ao listar (tira o que se resolveu) e a lista chegou mais nova que a contagem:
  // confere a contagem junto, em vez de esperar o próximo minuto.
  const chegouEm = consulta.dataUpdatedAt
  useEffect(() => {
    if (chegouEm > 0) {
      void queryClient.invalidateQueries({ queryKey: CHAVE_CONTAGEM })
    }
  }, [chegouEm, queryClient])
  return consulta
}

export function useMarcarAlertaComoLido() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: marcarAlertaComoLido,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_ALERTAS }),
    onError: () =>
      toast.error('Não foi possível marcar como lido', {
        description: 'Tente de novo em instantes.',
      }),
  })
}

export function useMarcarTodosComoLidos() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: marcarTodosAlertasComoLidos,
    onSuccess: () => {
      // Resposta na hora (Doherty): a contagem zera e as linhas perdem o destaque antes de a lista
      // voltar do servidor; a consulta que vem em seguida confirma ou corrige.
      queryClient.setQueryData(CHAVE_CONTAGEM, 0)
      queryClient.setQueriesData<{ itens?: Alerta[] }>(
        { queryKey: [...CHAVE_ALERTAS, 'lista'] },
        (lista) =>
          lista?.itens
            ? { ...lista, itens: lista.itens.map((a) => ({ ...a, read: true })) }
            : lista,
      )
      return queryClient.invalidateQueries({ queryKey: CHAVE_ALERTAS })
    },
    onError: () =>
      toast.error('Não foi possível marcar todos como lidos', {
        description: 'Tente de novo em instantes.',
      }),
  })
}
