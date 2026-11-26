import type { QueryClient } from '@tanstack/react-query'

/**
 * Chaves hierárquicas das visitas, todas começando por `['visitas']`:
 * - `['visitas', talhaoId]`: as visitas de um talhão;
 * - `['visitas', 'todas', de, ate, pagina]`: a lista paginada do painel.
 * O TanStack Query casa `invalidateQueries` por prefixo, então invalidar `['visitas']`
 * atualiza as duas listas. Toda mutação de visita (criar, editar, finalizar, excluir,
 * restaurar) deve passar por `invalidarVisitas`, para a aba do painel não ficar velha.
 */
export const CHAVE_VISITAS = ['visitas'] as const

export function chaveVisitasTodas(
  de: string,
  ate: string,
  pagina: number,
  talhaoId = '',
) {
  return [...CHAVE_VISITAS, 'todas', de, ate, pagina, talhaoId] as const
}

export function invalidarVisitas(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: CHAVE_VISITAS })
}
