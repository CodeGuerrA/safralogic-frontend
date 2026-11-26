import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Ciclo } from '@/api/tipos'
import { operacoesOptions } from '@/features/operacoes/data/consultas'
import {
  ORDENACOES_DE_OPERACAO,
  criarFiltrosDeOperacao,
} from '@/features/operacoes/filtrosDeOperacao'
import { ciclosOptions } from './data/fichaDoTalhao'
import { operacoesDaSafra } from './safras'

/**
 * As operações do talhão como a aba Operações mostra: recortadas pela safra escolhida (sem
 * safra, as do talhão), da mais nova à mais antiga, com os filtros e as ordens da lista, e a
 * safra em andamento, onde a operação agendada entra.
 */
export function useOperacoesDoTalhao(talhaoId: number, safra: Ciclo | null) {
  const operacoes = useQuery(operacoesOptions())
  const ciclos = useQuery(ciclosOptions(talhaoId))
  const cicloAtivoId = ciclos.data?.find((c) => c.status === 'ACTIVE')?.id ?? null

  const operacoesDoTalhao = useMemo(
    () =>
      operacoesDaSafra(operacoes.data, talhaoId, safra).sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    [operacoes.data, talhaoId, safra],
  )
  const filtros = useMemo(
    () => criarFiltrosDeOperacao(operacoesDoTalhao),
    [operacoesDoTalhao],
  )

  return {
    operacoes,
    operacoesDoTalhao,
    cicloAtivoId,
    filtros,
    ordenacoes: ORDENACOES_DE_OPERACAO,
  }
}
