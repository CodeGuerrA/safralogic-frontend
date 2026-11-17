import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import {
  gerarRelatorio,
  listarCiclosDoTalhao,
  listarRelatorios,
  type GerarRelatorioPayload,
} from '@/api/recursos'

export {
  MOTIVO_FALHA_RELATORIO,
  ROTULO_SITUACAO_RELATORIO,
  ROTULO_TIPO_RELATORIO,
} from '@/api/tipos'
export type { Relatorio } from '@/api/tipos'
export { RELATORIOS_POR_PAGINA, baixarPdfRelatorio } from '@/api/recursos'

/** Quanto cabe na busca: o campo não passa disso e o `q` lido da URL (editável à mão) é cortado aqui. */
export const TAMANHO_MAXIMO_DA_BUSCA = 100

/** Prefixo de todas as páginas do histórico: invalidar por ele atualiza a que está na tela. */
export const CHAVE_DOS_RELATORIOS = ['relatorios'] as const

/**
 * Uma página do histórico, filtrado por `q` (20 por página); a anterior fica na tela enquanto a próxima chega. Quem
 * acompanha a geração define o `refetchInterval` na tela.
 */
export const relatoriosOptions = (q: string, pagina: number) =>
  queryOptions({
    queryKey: [...CHAVE_DOS_RELATORIOS, q, pagina] as const,
    queryFn: () => listarRelatorios(pagina, q),
    placeholderData: keepPreviousData,
  })

/** Safras de um talhão, para dar nome à safra de cada relatório. A chave leva o id como texto. */
export const ciclosDoRelatorioOptions = (fieldId: number) =>
  queryOptions({
    queryKey: ['ciclos', String(fieldId)] as const,
    queryFn: () => listarCiclosDoTalhao(fieldId),
  })

/** Pede um relatório e só termina depois de a lista de relatórios ser buscada de novo. */
export function useGerarRelatorio() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (pedido: GerarRelatorioPayload) => gerarRelatorio(pedido),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_DOS_RELATORIOS }),
  })
}
