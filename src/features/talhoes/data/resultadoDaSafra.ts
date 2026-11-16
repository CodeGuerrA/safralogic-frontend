import { queryOptions } from '@tanstack/react-query'
import { obterResultadoDaSafra } from '@/api/recursos'

/** O resultado econômico da safra; a chave é a que a colheita, o custo e o preço esperado invalidam. */
export const resultadoDaSafraQuery = (safraId: number) =>
  queryOptions({
    queryKey: ['resultado-da-safra', safraId],
    queryFn: () => obterResultadoDaSafra(safraId),
  })
