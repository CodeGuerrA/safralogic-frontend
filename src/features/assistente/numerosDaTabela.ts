/**
 * Número no formato brasileiro, com ou sem unidade: `1.234,5`, `12 %`, `R$ 3.400,00`,
 * `2,5 t/ha`, `62 sc/ha`. Data (`12/03/2026`) e safra (`2025/26`) não casam, porque depois do
 * número só cabem `%` ou uma unidade que começa por letra.
 */
const NUMERO_PT_BR =
  /^[-+−]?(?:R\$\s?)?\d+(?:\.\d{3})*(?:,\d+)?(?:\s?(?:%|[\p{L}µ][\p{L}²³]*(?:\/[\p{L}²³]+)*\.?))?$/u

/** Célula sem dado: não decide se a coluna é numérica. */
const CELULA_VAZIA = /^(?:|[-–—]|n\/d|n\/a)$/i

export function ehNumeroPtBr(texto: string): boolean {
  return NUMERO_PT_BR.test(texto.trim())
}

/**
 * Uma coluna é numérica quando toda célula com dado é número (as vazias, "—" e "n/d" não contam)
 * e há pelo menos uma. É por ela que o cabeçalho acompanha o alinhamento dos valores.
 * `linhas` são as linhas do corpo da tabela, sem o cabeçalho.
 */
export function colunasNumericas(linhas: readonly (readonly string[])[]): boolean[] {
  const total = linhas.reduce((maior, linha) => Math.max(maior, linha.length), 0)
  return Array.from({ length: total }, (_, coluna) => {
    const valores = linhas
      .map((linha) => (linha[coluna] ?? '').trim())
      .filter((valor) => !CELULA_VAZIA.test(valor))
    return valores.length > 0 && valores.every(ehNumeroPtBr)
  })
}
