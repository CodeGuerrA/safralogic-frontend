import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  buscarInsumo,
  excluirInsumo,
  listarFazendas,
  listarLancamentos,
} from '@/api/recursos'

/**
 * Borda de acesso da ficha do insumo: só esta pasta (data/) fala com a camada api. A página e o
 * extrato recebem hooks prontos, e quem troca o serviço (ou o cache) mexe aqui.
 */

/** O insumo da ficha; 404 não tenta de novo, porque o endereço está errado ou ele foi excluído. */
export function useInsumo(insumoId: number) {
  return useQuery({
    queryKey: ['insumo', insumoId],
    queryFn: () => buscarInsumo(insumoId),
    retry: false,
  })
}

/** As fazendas, para dizer a de que o insumo é e para o formulário de edição. */
export function useFazendasDoEstoque() {
  return useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })
}

/** Uma página do extrato do insumo (20 por página); a anterior fica na tela enquanto a próxima chega. */
export function useExtratoDoInsumo(insumoId: number, pagina: number) {
  return useQuery({
    queryKey: ['lancamentos', insumoId, pagina],
    queryFn: () => listarLancamentos(insumoId, pagina),
    placeholderData: keepPreviousData,
  })
}

/** Exclui o insumo e atualiza a lista do estoque. */
export function useExcluirInsumo() {
  const queryClient = useQueryClient()
  return async (insumoId: number) => {
    await excluirInsumo(insumoId)
    await queryClient.invalidateQueries({ queryKey: ['insumos'] })
  }
}
