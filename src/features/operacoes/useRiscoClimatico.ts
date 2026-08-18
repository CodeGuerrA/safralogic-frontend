import { useQuery } from '@tanstack/react-query'
import { avaliarRiscoClimatico } from '@/api/recursos'
import type { TipoOperacao } from '@/api/tipos'

/**
 * Só consulta quando tipo + talhão + data estão todos preenchidos. O
 * `queryKey` troca a cada mudança de campo — o React Query já descarta
 * resposta antiga fora de ordem sozinho, sem precisar do contador manual
 * (`weatherRequestToken`) que o legado usava pra isso.
 */
export function useRiscoClimatico(fieldId: number, type: string, date: string) {
  return useQuery({
    queryKey: ['risco-climatico', fieldId, type, date],
    queryFn: () => avaliarRiscoClimatico(fieldId, type as TipoOperacao, date),
    enabled: !!fieldId && !!type && !!date,
    staleTime: 5 * 60_000,
  })
}
