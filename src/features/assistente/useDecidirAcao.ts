import { useCallback, type Dispatch } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { AcaoConversa } from './conversaReducer'
import { decidirAcao, mensagemDoErro, type DecisaoAcao } from './data/assistente'
import { DESFAZER_SEM_CONEXAO, desfechoDaDecisao, type MudancaDaAcao } from './desfechoDaDecisao'
import type { AcaoNaMensagem } from './tipos'

/**
 * Confirmar e Descartar mandam o id da proposta; Desfazer manda o id da ação
 * inversa que voltou no Salvo. O cartão é sempre achado pelo id da proposta,
 * então os três desfechos ficam no mesmo cartão.
 *
 * Quando o servidor grava (Salvo ou Desfeito), as telas em cache ficam velhas: a
 * gravação foi por fora das mutações delas. Sem invalidar, o Abrir mostrava a
 * operação ainda no dia antigo por até 30 s (o staleTime do portal).
 */
export function useDecidirAcao(dispatch: Dispatch<AcaoConversa>) {
  const queryClient = useQueryClient()
  return useCallback(
    async (acao: AcaoNaMensagem, decisao: DecisaoAcao, documento?: string) => {
      const desfazer = decisao === 'desfazer'
      const idEnviado = desfazer ? acao.idDesfazer : acao.id
      if (!idEnviado) return
      // No desfazer o registro segue salvo: a frase do salvo fica à vista enquanto o pedido vai.
      const enviando: MudancaDaAcao = desfazer
        ? { situacao: 'enviando', falhaDesfazer: null }
        : { situacao: 'enviando', mensagem: null }
      dispatch({ tipo: 'ATUALIZAR_ACAO', idAcao: acao.id, mudanca: enviando })
      try {
        const resposta = await decidirAcao(idEnviado, decisao, documento)
        dispatch({ tipo: 'ATUALIZAR_ACAO', idAcao: acao.id, mudanca: desfechoDaDecisao(acao, decisao, resposta) })
        const gravou = (!desfazer && resposta.situacao === 'salva') || (desfazer && resposta.situacao === 'desfeita')
        if (gravou) void queryClient.invalidateQueries()
      } catch (error) {
        // Rede ou 5xx: a proposta pode seguir valendo, então volta a esperar o clique com o motivo à vista.
        const mudanca: MudancaDaAcao = desfazer
          ? { situacao: 'salva', falhaDesfazer: DESFAZER_SEM_CONEXAO }
          : {
              situacao: 'aguardando',
              mensagem: mensagemDoErro(error, 'Não foi possível falar com o sistema. Verifique sua conexão e tente de novo.'),
            }
        dispatch({ tipo: 'ATUALIZAR_ACAO', idAcao: acao.id, mudanca })
      }
    },
    [dispatch, queryClient],
  )
}
