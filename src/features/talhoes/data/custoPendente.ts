import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import {
  TAMANHO_DA_PAGINA_DE_CUSTO,
  informarCustoDaOperacao,
  listarOperacoesSemCusto,
} from '@/api/recursos'
import { invalidarOperacoes } from '@/features/operacoes/invalidarOperacoes'

/**
 * Borda de dados do custo pendente: o diálogo da lista não fala com `@/api` direto (decisão do
 * Carlos, "data/ aos poucos"). Aqui ficam a consulta paginada, a gravação do custo e a leitura
 * do erro do servidor.
 */

export { TAMANHO_DA_PAGINA_DE_CUSTO }

/** Código que o servidor manda quando a safra já foi encerrada. */
const SAFRA_ENCERRADA = 'OPERATION_COST_CYCLE_COMPLETED'

/** As operações da safra sem custo, uma página por vez (a anterior fica na tela enquanto a nova chega). */
export function useOperacoesSemCusto(safraId: number, pagina: number, aberto: boolean) {
  return useQuery({
    queryKey: ['operacoes-da-safra', safraId, 'sem-custo', pagina],
    queryFn: () => listarOperacoesSemCusto(safraId, pagina),
    enabled: aberto,
    placeholderData: keepPreviousData,
  })
}

/** Grava o custo de uma operação e, separado, recalcula tudo o que depende dele. */
export function useCustoDaOperacao() {
  const queryClient = useQueryClient()
  return {
    gravar: (operacaoId: number, custo: number) =>
      informarCustoDaOperacao(operacaoId, custo),
    recalcular: () => invalidarOperacoes(queryClient),
  }
}

export type FalhaDoCusto =
  | { readonly tipo: 'safra-encerrada' }
  | { readonly tipo: 'mensagem'; readonly texto: string }

/** Traduz a falha do servidor: safra encerrada trava a lista; o resto vira o texto da linha. */
export function lerFalhaDoCusto(erro: unknown): FalhaDoCusto {
  if (erro instanceof ApiError) {
    const detalhes = typeof erro.details === 'object' ? erro.details : null
    if ((detalhes as { code?: string } | null)?.code === SAFRA_ENCERRADA)
      return { tipo: 'safra-encerrada' }
    return { tipo: 'mensagem', texto: erro.message }
  }
  return { tipo: 'mensagem', texto: 'Não foi possível salvar o custo. Tente de novo.' }
}
