import { queryOptions } from '@tanstack/react-query'
import { obterPadroesDaCultura, obterRegiaoManual } from '@/api/recursos'

/** Dados da região (UF) usados pela calculadora; só consulta quando há UF. Não muda durante a sessão. */
export const regiaoManualOptions = (uf: string | null) =>
  queryOptions({
    queryKey: ['regiao-manual', uf] as const,
    queryFn: () => obterRegiaoManual(uf!),
    enabled: !!uf,
    staleTime: Infinity,
    retry: false,
  })

/** Padrões da cultura naquela região. A página diz quando já dá para consultar (`pronto`). */
export const padroesDaCulturaOptions = (
  uf: string | null,
  cultura: string | null,
  pronto: boolean,
) =>
  queryOptions({
    queryKey: ['padroes-da-cultura', uf, cultura] as const,
    queryFn: () => obterPadroesDaCultura(uf, cultura),
    enabled: pronto,
    staleTime: Infinity,
    retry: false,
  })
