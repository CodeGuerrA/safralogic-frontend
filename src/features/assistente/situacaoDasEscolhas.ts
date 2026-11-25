import type { MensagemChat } from './tipos'

/**
 * Em que pé está a pergunta de escolha da mensagem `indice`:
 * - aberta: é a última mensagem, esperando o toque;
 * - enviando: a pessoa escolheu e a resposta ainda está chegando;
 * - falhou: a resposta seguinte deu erro antes de trazer qualquer conteúdo, então dá para tocar de novo;
 * - encerrada: a conversa seguiu (veio resposta ou outra pergunta).
 */
export type SituacaoEscolhas = 'aberta' | 'enviando' | 'falhou' | 'encerrada'

export function situacaoDasEscolhas(mensagens: MensagemChat[], indice: number, enviando: boolean): SituacaoEscolhas {
  const depois = mensagens.slice(indice + 1)
  if (depois.length === 0) return 'aberta'
  const respostas = depois.filter((m) => m.papel === 'assistente')
  if (respostas.some((m) => m.escolhas?.length || !semConteudo(m))) return 'encerrada'
  if (enviando) return 'enviando'
  return respostas.some((m) => m.erro) ? 'falhou' : 'encerrada'
}

function semConteudo(m: MensagemChat): boolean {
  return !m.texto && m.ferramentas.length === 0 && !m.acao && !m.tarefaEmEspera
}
