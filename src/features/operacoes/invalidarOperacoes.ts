import type { QueryClient } from '@tanstack/react-query'

/** Listas e contas da safra que mudam quando uma operação muda (custo, data, situação, colheita). */
const CHAVES_DO_RESULTADO = [
  ['operacoes-da-safra'],
  ['resultado-da-safra'],
  ['resultados-do-talhao'],
] as const

/**
 * Resultado da safra (custo, receita, lucro), comparativo do talhão e a lista da safra
 * encerrada. O TanStack Query casa a chave por prefixo, então o id da safra não precisa ir.
 */
export function invalidarResultadosDaSafra(queryClient: QueryClient) {
  return Promise.all(
    CHAVES_DO_RESULTADO.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  )
}

/**
 * Toda mutação de operação (criar, editar, finalizar, reabrir, remarcar, excluir) passa
 * por aqui: atualiza as listas de operações e o resultado da safra, que soma o custo delas.
 */
export function invalidarOperacoes(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['operacoes'] }),
    invalidarResultadosDaSafra(queryClient),
  ])
}
