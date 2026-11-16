import type { Operacao } from '@/api/tipos'
import type { OperacaoPayload } from '@/api/recursos'
import { lerDecimalBrasileiro } from '@/lib/formatadores'

/** Limites do servidor (`CostValue`): 10 dígitos inteiros, 2 casas, não negativo. */
const INTEIROS = 10
const CASAS = 2

export type LeituraDoCusto =
  | { readonly tipo: 'vazio' }
  | { readonly tipo: 'valor'; readonly valor: number }
  | { readonly tipo: 'erro'; readonly mensagem: string }

function casasDe(valor: number): number {
  const escrito = String(valor)
  if (escrito.includes('e')) return Number.POSITIVE_INFINITY
  return escrito.split('.')[1]?.length ?? 0
}

/**
 * Lê o custo como se escreve no Brasil ("1.234,50"). Em branco é "sem custo", nunca zero:
 * o resultado da safra conta como pendente a operação sem custo, e zero declara que a
 * operação não custou nada.
 */
export function lerCusto(texto: string): LeituraDoCusto {
  const lido = lerDecimalBrasileiro(texto)
  if (lido.tipo === 'vazio') return { tipo: 'vazio' }
  if (lido.tipo === 'invalido' || lido.valor < 0)
    return {
      tipo: 'erro',
      mensagem: 'Digite um valor em reais, igual ou maior que zero.',
    }
  if (casasDe(lido.valor) > CASAS)
    return { tipo: 'erro', mensagem: `Use até ${CASAS} casas depois da vírgula.` }
  if (String(Math.trunc(lido.valor)).length > INTEIROS)
    return { tipo: 'erro', mensagem: `Use até ${INTEIROS} dígitos antes da vírgula.` }
  return { tipo: 'valor', valor: lido.valor }
}

/** O custo como volta para o campo: vírgula decimal, sem milhar (o campo lê o ponto como milhar). */
export function textoDoCusto(custo: number | null | undefined): string {
  return custo == null
    ? ''
    : custo.toLocaleString('pt-BR', {
        useGrouping: false,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
}

/**
 * O que mandar no campo `cost` do PUT: o servidor mantém o custo quando o campo falta, limpa
 * com `null` e troca com número. Campo em branco sobre operação que já tinha custo limpa;
 * sobre operação sem custo, nem manda.
 */
export function custoParaEnviar(
  leitura: LeituraDoCusto,
  atual: number | null | undefined,
): Pick<OperacaoPayload, 'cost'> {
  if (leitura.tipo === 'valor') return { cost: leitura.valor }
  if (leitura.tipo === 'vazio' && atual != null) return { cost: null }
  return {}
}

/**
 * O PUT da operação exige o objeto inteiro (não é PATCH): para só mexer no custo, devolve
 * tudo o que a operação já tem. Só serve para operação pendente, que é a única que o
 * servidor deixa editar.
 */
export function payloadDaOperacao(
  operacao: Operacao,
  custo: Pick<OperacaoPayload, 'cost'>,
): OperacaoPayload {
  return {
    fieldId: operacao.fieldId,
    cycleId: operacao.cycleId == null ? null : Number(operacao.cycleId),
    type: operacao.type,
    date: operacao.date,
    time: operacao.hora.length === 5 ? `${operacao.hora}:00` : operacao.hora,
    area: operacao.area ?? 0,
    equipment: operacao.equipamento ?? undefined,
    operator: operacao.operador ?? undefined,
    productDescription: operacao.produto ?? undefined,
    dosage: operacao.dosagem ?? undefined,
    cropVariety: operacao.variedadeCultura ?? undefined,
    estimatedYield: operacao.estimativaProdutividade ?? undefined,
    grainMoisture: operacao.umidadeGraos ?? undefined,
    destination: operacao.destino ?? undefined,
    ...custo,
  }
}
