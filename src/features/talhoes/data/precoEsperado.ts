import { useMutation, useQueryClient } from '@tanstack/react-query'
import { alterarPrecoEsperado } from '@/api/recursos'
import type { Ciclo } from '@/api/tipos'
import { invalidarResultadosDaSafra } from '@/features/operacoes/invalidarOperacoes'

/**
 * Grava (ou apaga, com `null`) o preço esperado da saca. Depois de gravar, invalida pelo prefixo as chaves do
 * resultado da safra, do comparativo do talhão e da lista de safras; o `onSuccess` devolve a promessa, então a
 * gravação só termina quando o resultado novo chegou e o diálogo não fecha com o número velho na tela
 * (nota frontend-state, item 2 e armadilha final; TanStack Query v5, "Invalidations from Mutations").
 */
export function useAlterarPrecoEsperado(safra: Pick<Ciclo, 'id' | 'fieldId'>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (preco: number | null) => alterarPrecoEsperado(safra.id, preco),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ciclos', safra.fieldId] }),
        invalidarResultadosDaSafra(queryClient),
      ]),
  })
}
