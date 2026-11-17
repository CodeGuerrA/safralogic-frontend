import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { operacoesOptions, type Operacao } from '@/features/operacoes/data/consultas'

/**
 * A data do próximo plantio agendado do talhão e ainda não feito, se houver. Usa a mesma consulta
 * das operações (chave compartilhada, sem pedido a mais) e escolhe a data aqui, no `select`.
 * O filtro `fieldId` da API não serve: ele devolve só as operações da safra ativa e deixaria
 * de fora o plantio agendado de talhão sem safra.
 */
export function usePlantioAgendado(talhaoId: number, hoje: string): string | null {
  const proximaData = useCallback(
    (operacoes: Operacao[]): string | null =>
      operacoes
        .filter(
          (o) =>
            o.fieldId === talhaoId &&
            o.type === 'PLANTING' &&
            o.status === 'PENDING' &&
            o.date >= hoje,
        )
        .map((o) => o.date)
        .sort()[0] ?? null,
    [talhaoId, hoje],
  )
  return useQuery({ ...operacoesOptions(), select: proximaData }).data ?? null
}
