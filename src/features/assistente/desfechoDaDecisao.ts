import type { DecisaoAcao, RespostaAcao } from '@/api/assistente'
import type { AcaoNaMensagem } from './tipos'

export type MudancaDaAcao = Partial<
  Pick<AcaoNaMensagem, 'situacao' | 'mensagem' | 'linkSalvo' | 'idDesfazer' | 'falhaDesfazer'>
>

/** O 404 do desfazer junta vencida e já usada; a frase genérica da proposta ("peça de novo") não cabe aqui. */
export const DESFAZER_VENCIDO = 'O prazo para desfazer acabou. A alteração continua salva.'

/** Rede ou 5xx no desfazer: frase fixa, nunca o texto cru do erro; o botão continua para tentar de novo. */
export const DESFAZER_SEM_CONEXAO = 'Não foi possível desfazer agora. Verifique sua conexão e tente de novo.'

/**
 * Traduz a resposta do servidor na mudança do cartão. O desfazer é o caso
 * especial: o registro já está salvo, então um "falhou" (ou um 404) dele não
 * vira "Não salvou". O cartão continua Salvo com a frase do salvo, mostra o
 * motivo à parte e perde o botão Desfazer, porque tentar de novo não ia adiantar.
 */
export function desfechoDaDecisao(acao: AcaoNaMensagem, decisao: DecisaoAcao, resposta: RespostaAcao): MudancaDaAcao {
  if (decisao === 'desfazer' && (resposta.situacao === 'falhou' || resposta.situacao === 'vencida')) {
    const motivo = resposta.situacao === 'vencida' ? DESFAZER_VENCIDO : resposta.mensagem
    return { situacao: 'salva', falhaDesfazer: motivo, idDesfazer: null }
  }
  return {
    situacao: resposta.situacao,
    mensagem: resposta.mensagem,
    linkSalvo: resposta.link ?? acao.linkSalvo,
    idDesfazer: resposta.situacao === 'salva' ? resposta.idDesfazer : null,
    falhaDesfazer: null,
  }
}
