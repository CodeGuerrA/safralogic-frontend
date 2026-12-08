import type { MensagemChat } from './tipos'

/**
 * A caixa de opções diz "Ou responda com o número": só o número ("2" ou "2.") de uma opção da caixa ainda aberta (a
 * última mensagem) vale o clique nela e vira o pedido inteiro da opção. Fora disso, devolve null e o texto vai como
 * foi digitado: o servidor não sabe qual lista estava na tela.
 */
export function escolhaPeloNumero(mensagens: MensagemChat[], texto: string): string | null {
  const numero = /^(\d{1,2})\.?$/.exec(texto.trim())
  const ultima = mensagens.at(-1)
  if (!numero || ultima?.papel !== 'assistente' || !ultima.escolhas?.length) return null
  return ultima.escolhas[Number(numero[1]) - 1]?.valor ?? null
}
