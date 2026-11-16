import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { listarInsumos, type FiltroDeInsumos } from '@/api/recursos'

export { INSUMOS_POR_PAGINA } from '@/api/recursos'
export { ROTULO_GRUPO, ROTULO_UNIDADE } from '@/api/tipos'

/** Uma página do estoque, com os filtros da tela. Mantém a página anterior enquanto a nova chega. */
export const insumosOptions = (filtro: FiltroDeInsumos) =>
  queryOptions({
    queryKey: [
      'insumos',
      filtro.fazendaId,
      filtro.busca,
      filtro.abaixoDoMinimo,
      filtro.pagina,
    ] as const,
    queryFn: () => listarInsumos(filtro),
    placeholderData: keepPreviousData,
  })
