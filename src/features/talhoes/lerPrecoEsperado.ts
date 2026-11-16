import { lerDecimalBrasileiro } from '@/lib/formatadores'

/** Limites do servidor (`ExpectedPriceRequest`): 8 dígitos inteiros e 2 casas, maior que zero. */
const INTEIROS = 8
const CASAS = 2

export type LeituraDoPreco =
  | { readonly tipo: 'valor'; readonly valor: number | null }
  | { readonly tipo: 'erro'; readonly mensagem: string }

function casasDe(valor: number): number {
  const escrito = String(valor)
  if (escrito.includes('e')) return Number.POSITIVE_INFINITY
  return escrito.split('.')[1]?.length ?? 0
}

/**
 * Lê o preço esperado como se escreve no Brasil ("1.234,50"). Em branco quer dizer "sem preço":
 * o valor nulo apaga o preço já informado, nunca vira zero.
 */
export function lerPrecoEsperado(texto: string): LeituraDoPreco {
  const lido = lerDecimalBrasileiro(texto)
  if (lido.tipo === 'vazio') return { tipo: 'valor', valor: null }
  if (lido.tipo === 'invalido' || lido.valor <= 0)
    return {
      tipo: 'erro',
      mensagem: 'Digite um preço maior que zero, ou deixe em branco para apagar.',
    }
  if (casasDe(lido.valor) > CASAS)
    return { tipo: 'erro', mensagem: `Use até ${CASAS} casas depois da vírgula.` }
  if (String(Math.trunc(lido.valor)).length > INTEIROS)
    return { tipo: 'erro', mensagem: `Use até ${INTEIROS} dígitos antes da vírgula.` }
  return { tipo: 'valor', valor: lido.valor }
}

/** O preço como volta para o campo: vírgula decimal, sem milhar (o campo lê o ponto como milhar). */
export function textoDoPreco(preco: number | null | undefined): string {
  return preco == null
    ? ''
    : preco.toLocaleString('pt-BR', {
        useGrouping: false,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
}
