import { useCallback, type Dispatch } from 'react'
import type { AcaoConversa } from './conversaReducer'
import { decidirAcao, mensagemDoErro, type DecisaoAcao } from './data/assistente'
import { desfechoDaDecisao } from './desfechoDaDecisao'
import type { AcaoNaMensagem } from './tipos'

/**
 * Confirmar e Descartar mandam o id da proposta; Desfazer manda o id da ação
 * inversa que voltou no Salvo. O cartão é sempre achado pelo id da proposta,
 * então os três desfechos ficam no mesmo cartão.
 */
export function useDecidirAcao(dispatch: Dispatch<AcaoConversa>) {
  return useCallback(
    async (acao: AcaoNaMensagem, decisao: DecisaoAcao, documento?: string) => {
      const idEnviado = decisao === 'desfazer' ? acao.idDesfazer : acao.id
      if (!idEnviado) return
      dispatch({ tipo: 'ATUALIZAR_ACAO', idAcao: acao.id, mudanca: { situacao: 'enviando', mensagem: null } })
      try {
        const resposta = await decidirAcao(idEnviado, decisao, documento)
        dispatch({ tipo: 'ATUALIZAR_ACAO', idAcao: acao.id, mudanca: desfechoDaDecisao(acao, decisao, resposta) })
      } catch (error) {
        // Rede ou 5xx: a proposta pode seguir valendo, então volta a esperar o clique com o motivo à vista.
        dispatch({
          tipo: 'ATUALIZAR_ACAO',
          idAcao: acao.id,
          mudanca: {
            situacao: decisao === 'desfazer' ? 'salva' : 'aguardando',
            mensagem: mensagemDoErro(error, 'Não foi possível falar com o sistema. Verifique sua conexão e tente de novo.'),
          },
        })
      }
    },
    [dispatch],
  )
}
