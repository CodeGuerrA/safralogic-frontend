import type { DecisaoAcao, RespostaAcao } from '@/api/assistente'
import type { AcaoNaMensagem } from './tipos'

type Mudanca = Partial<Pick<AcaoNaMensagem, 'situacao' | 'mensagem' | 'linkSalvo' | 'idDesfazer'>>

/**
 * Traduz a resposta do servidor na mudança do cartão. O desfazer é o caso
 * especial: o registro já está salvo, então um "falhou" (ou um 404) dele não
 * vira "Não salvou". O cartão continua Salvo, mostra o motivo do servidor e
 * perde o botão Desfazer, porque tentar de novo não ia adiantar.
 */
export function desfechoDaDecisao(acao: AcaoNaMensagem, decisao: DecisaoAcao, resposta: RespostaAcao): Mudanca {
  if (decisao === 'desfazer' && (resposta.situacao === 'falhou' || resposta.situacao === 'vencida')) {
    return { situacao: 'salva', mensagem: resposta.mensagem, idDesfazer: null }
  }
  return {
    situacao: resposta.situacao,
    mensagem: resposta.mensagem,
    linkSalvo: resposta.link ?? acao.linkSalvo,
    idDesfazer: resposta.situacao === 'salva' ? resposta.idDesfazer : null,
  }
}
