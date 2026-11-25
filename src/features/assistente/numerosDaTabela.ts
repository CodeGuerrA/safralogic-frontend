/**
 * Número no formato brasileiro, com ou sem unidade: `1.234,5`, `12 %`, `R$ 3.400,00`,
 * `2,5 t/ha`, `62 sc/ha`. Data (`12/03/2026`) e safra (`2025/26`) não casam, porque depois do
 * número só cabem `%` ou uma unidade que começa por letra.
 */
const NUMERO_PT_BR =
  /^[-+−]?(?:R\$\s?)?\d+(?:\.\d{3})*(?:,\d+)?(?:\s?(?:%|[\p{L}µ][\p{L}²³]*(?:\/[\p{L}²³]+)*\.?))?$/u

/** Célula sem dado: não decide se a coluna é numérica. */
const CELULA_VAZIA = /^(?:|[-–—]|n\/d|n\/a)$/i

/** Inteiro comprido sem separador é identificador (CPF, telefone, inscrição), não quantidade. */
const IDENTIFICADOR = /^[-+\u2212]?\d{11,}$/

/** Quatro dígitos entre 1900 e 2100: ano. */
const ANO = /^(?:19\d\d|20\d\d|2100)$/

export function ehNumeroPtBr(texto: string): boolean {
  const limpo = texto.trim()
  return NUMERO_PT_BR.test(limpo) && !IDENTIFICADOR.test(limpo)
}

/**
 * Uma coluna é numérica quando toda célula com dado é número (as vazias, "—" e "n/d" não contam),
 * há pelo menos uma, e a coluna não é só de anos. O alinhamento é da coluna inteira, cabeçalho junto.
 * `linhas` são as linhas do corpo da tabela, sem o cabeçalho.
 */
export function colunasNumericas(linhas: readonly (readonly string[])[]): boolean[] {
  const total = linhas.reduce((maior, linha) => Math.max(maior, linha.length), 0)
  return Array.from({ length: total }, (_, coluna) => {
    const valores = linhas
      .map((linha) => (linha[coluna] ?? '').trim())
      .filter((valor) => !CELULA_VAZIA.test(valor))
    return valores.length > 0 && valores.every(ehNumeroPtBr) && !valores.every((v) => ANO.test(v))
  })
}
