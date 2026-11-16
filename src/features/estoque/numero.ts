import { lerDecimal } from '@/lib/formatadores'

/**
 * Lê o campo de quantidade ou de preço digitado em texto. `undefined` é "em branco
 * ou inválido": a tela escolhe a mensagem. Zero só vale quando `permitirZero`.
 */
export function lerValor(texto: string, permitirZero = false): number | undefined {
  const leitura = lerDecimal(texto)
  if (leitura.tipo !== 'numero') return undefined
  if (leitura.valor < 0) return undefined
  if (leitura.valor === 0 && !permitirZero) return undefined
  return leitura.valor
}
