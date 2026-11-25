import remend from 'remend'

/** Marcador que o remend põe no lugar de uma imagem ainda sem endereço completo. */
const IMAGEM_INCOMPLETA = /!\[[^\]]*\]\(streamdown:incomplete-image\)/g

/**
 * Fecha o Markdown pela metade do bloco que ainda está sendo escrito (`**negri` vira negrito,
 * `[texto](https://ex` vira só `texto`), para a tela nunca mostrar os símbolos crus.
 *
 * Só o último bloco passa por aqui, e só enquanto a resposta é escrita: os blocos fechados já
 * estão completos, e a resposta pronta é exibida exatamente como o servidor mandou.
 * `text-only` mostra só o texto do link que ainda não fechou, em vez de um link para um
 * endereço de mentira; a imagem sem endereço completo some, porque não dá para exibi-la.
 */
export function fecharBlocoAberto(bloco: string): string {
  return remend(bloco, { linkMode: 'text-only' }).replace(IMAGEM_INCOMPLETA, '')
}
