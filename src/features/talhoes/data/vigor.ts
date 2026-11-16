import { queryOptions } from '@tanstack/react-query'
import { buscarVigorDoTalhao } from '@/api/recursos'

/** Período pedido ao servidor; sem ele, o servidor escolhe as duas safras mais recentes. */
export interface PeriodoPedido {
  readonly from: string
  readonly to: string
}

/**
 * Fábrica de chaves do vigor. Todo parâmetro do pedido entra na chave (talhão, from e to): dois pedidos
 * diferentes nunca dividem o mesmo cache. `doTalhao` é o prefixo, para invalidar todas as safras de um talhão
 * de uma vez (ponto novo, área nova).
 */
export const chavesDoVigor = {
  todos: ['vigor'] as const,
  doTalhao: (talhaoId: number) => ['vigor', talhaoId] as const,
  serie: (talhaoId: number, periodo?: PeriodoPedido) =>
    ['vigor', talhaoId, periodo?.from ?? null, periodo?.to ?? null] as const,
}

/**
 * Fonte única de queryKey e queryFn do vigor: quem lê (useQuery) e quem invalida usam a mesma definição.
 * O servidor lê o quadrado de 50 m em volta do ponto, então a resposta depende também do ponto e da área do
 * talhão: quem muda um dos dois invalida `chavesDoVigor.doTalhao`.
 */
export function vigorDoTalhaoOptions(talhaoId: number, periodo?: PeriodoPedido) {
  return queryOptions({
    queryKey: chavesDoVigor.serie(talhaoId, periodo),
    queryFn: () => buscarVigorDoTalhao(talhaoId, periodo),
    staleTime: 5 * 60_000,
  })
}
