import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  buscarInsumo,
  excluirInsumo,
  listarInsumos,
  listarLancamentos,
  type FiltroDeInsumos,
} from '@/api/recursos'

export { INSUMOS_POR_PAGINA } from '@/api/recursos'
export { ROTULO_GRUPO, ROTULO_UNIDADE } from '@/api/tipos'

/** Prefixo comum das páginas do estoque: invalidar por ele atualiza todas de uma vez. */
export const CHAVE_DOS_INSUMOS = ['insumos'] as const

/** Uma página do estoque, com os filtros da tela. Mantém a página anterior enquanto a nova chega. */
export const insumosOptions = (filtro: FiltroDeInsumos) =>
  queryOptions({
    queryKey: [
      ...CHAVE_DOS_INSUMOS,
      filtro.fazendaId,
      filtro.busca,
      filtro.abaixoDoMinimo,
      filtro.pagina,
    ] as const,
    queryFn: () => listarInsumos(filtro),
    placeholderData: keepPreviousData,
  })

/** Um insumo pela ficha. Sem nova tentativa: o 404 vira a tela "não encontrado". */
export const insumoOptions = (id: number) =>
  queryOptions({
    queryKey: ['insumo', id] as const,
    queryFn: () => buscarInsumo(id),
    retry: false,
  })

/** Uma página do extrato do insumo (20 por página); a anterior fica na tela enquanto a próxima chega. */
export function useExtratoDoInsumo(insumoId: number, pagina: number) {
  return useQuery({
    queryKey: ['lancamentos', insumoId, pagina],
    queryFn: () => listarLancamentos(insumoId, pagina),
    placeholderData: keepPreviousData,
  })
}

/** Exclui o insumo e só termina depois de as páginas do estoque serem buscadas de novo. */
export function useExcluirInsumo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => excluirInsumo(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_DOS_INSUMOS }),
  })
}
