import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { buscarInsumo, listarInsumos, type FiltroDeInsumos } from '@/api/recursos'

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
