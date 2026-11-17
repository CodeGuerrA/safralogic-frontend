/*
 * Decêndios do ZARC: o ano em 36 pedaços, três por mês. dec1 é de 1 a 10 de janeiro,
 * dec2 de 11 a 20, dec3 do dia 21 ao fim do mês, e assim até dec36 (dezembro).
 * CONVENÇÃO nossa, não fato da fonte: o dicionário de dados da Tábua de Risco do MAPA só diz
 * "decêndios de 1 a 36" (colunas dec1 a dec36), sem dizer a que datas cada um corresponde.
 */

export const TOTAL_DE_DECENDIOS = 36

export const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const

const PERIODOS = ['de 1 a 10', 'de 11 a 20', 'do dia 21 ao fim do mês'] as const

/** O decêndio (1 a 36) de uma data ISO (AAAA-MM-DD), sem fuso no meio. O dia 31 é do terceiro. */
export function decendioDaData(iso: string): number {
  const [, mes, dia] = iso.split('-').map(Number)
  const parte = dia! <= 10 ? 0 : dia! <= 20 ? 1 : 2
  return (mes! - 1) * 3 + parte + 1
}

/** "Outubro, de 11 a 20": o decêndio escrito, para o leitor de tela e para o texto da ficha. */
export function descricaoDoDecendio(decendio: number): string {
  const indice = decendio - 1
  return `${MESES[Math.floor(indice / 3)]}, ${PERIODOS[indice % 3]}`
}

/** Mês (0 a 11) de um decêndio. */
export function mesDoDecendio(decendio: number): number {
  return Math.floor((decendio - 1) / 3)
}

/** "2º decêndio de outubro": o nome curto do decêndio, para o leitor de tela e a legenda. */
export function nomeDoDecendio(decendio: number): string {
  const indice = decendio - 1
  return `${(indice % 3) + 1}º decêndio de ${MESES[Math.floor(indice / 3)]!.toLowerCase()}`
}

/**
 * O primeiro dia do decêndio como data ISO, na próxima vez em que ele chega: do decêndio de
 * hoje em diante vale o ano de hoje; um decêndio que já passou este ano vale o ano seguinte.
 */
export function primeiroDiaDoDecendio(decendio: number, hoje: string): string {
  const ano = Number(hoje.slice(0, 4)) + (decendio < decendioDaData(hoje) ? 1 : 0)
  const indice = decendio - 1
  const mes = String(Math.floor(indice / 3) + 1).padStart(2, '0')
  const dia = ['01', '11', '21'][indice % 3]!
  return `${ano}-${mes}-${dia}`
}
