/**
 * Só estes títulos: `Fonte(s)`, `Fontes e Referências`, `Fontes consultadas`, `Referências`, com ":" opcional.
 * "Fontes de potássio" ou "Fonte de nitrogênio" são assunto agronômico, não a lista de fontes da resposta.
 */
const TITULO_DE_FONTES =
  /^(?:fontes?(?:\s+e\s+refer[êe]ncias?|\s+consultadas?)?|refer[êe]ncias)\s*:?$/iu
const LINHA_DE_TITULO = /^#{1,6}\s+(.+?)\s*#*\s*$/
const MARCADOR_DE_ITEM = /^\s*(?:[-*+]|\d+[.)])\s/
const TEM_LINK = /\]\([^)\s]+\)|https?:\/\//i

/** Texto do título se o bloco inteiro é uma linha de título (`## Algo`); senão `null`. */
function textoDoTitulo(bloco: string): string | null {
  const achado = LINHA_DE_TITULO.exec(bloco.trim())
  return bloco.includes('\n') || achado === null ? null : (achado[1] ?? null)
}

function nivelDoTitulo(bloco: string): number {
  return /^#+/.exec(bloco.trim())?.[0].length ?? 0
}

export function ehTituloDeFontes(texto: string): boolean {
  return TITULO_DE_FONTES.test(texto.trim().replaceAll('*', ''))
}

/**
 * Diz, para cada bloco, se ele pertence à seção de fontes: tudo o que vem depois de um título
 * "Fontes" até o próximo título. O bloco do próprio título não conta (ele continua sendo título).
 */
export function blocosDeFontes(blocos: readonly string[]): boolean[] {
  let dentro = false
  return blocos.map((bloco) => {
    const titulo = textoDoTitulo(bloco)
    if (titulo !== null) {
      const nivel = nivelDoTitulo(bloco)
      dentro = (nivel === 2 || nivel === 3) && ehTituloDeFontes(titulo)
      return false
    }
    return dentro
  })
}

/** Domínio para mostrar no chip (`www.embrapa.br` vira `embrapa.br`); `null` se o endereço não é http(s). */
export function dominioDe(endereco: string | undefined): string | null {
  if (!endereco) return null
  try {
    const url = new URL(endereco)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

/** Nome do chip: o texto do link; se o texto é a própria URL, o domínio; sem texto, o domínio. */
export function nomeDaFonte(texto: string, endereco: string | undefined): string {
  const limpo = texto.trim()
  if (/^https?:\/\//i.test(limpo)) return dominioDe(limpo) ?? limpo
  return limpo || dominioDe(endereco) || ''
}

/**
 * A lista só vira chips se todo item tem um link. Item de texto puro (uma fonte sem endereço)
 * deixa a lista inteira como lista normal, que mostra o texto como ele veio.
 */
export function listaSoDeLinks(bloco: string): boolean {
  const itens = bloco.split('\n').filter((linha) => MARCADOR_DE_ITEM.test(linha))
  return itens.length > 0 && itens.every((linha) => TEM_LINK.test(linha))
}
