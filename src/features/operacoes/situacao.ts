import type { Operacao } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { diasEntre } from '@/lib/datas'
import { hojeIso } from '@/relogio'

/*
 * Situação das operações de um talhão: a próxima, quando ela acontece e o que
 * está atrasado. Fonte única para o resumo do talhão e para a lista de talhões
 * da fazenda, que precisam dizer a mesma coisa da mesma operação.
 */

/** Pendente com data passada: ainda não foi feita e já devia ter sido. */
export function estaAtrasada(operacao: Operacao, hoje = hojeIso()) {
  return operacao.status === 'PENDING' && operacao.date < hoje
}

/** Quantos dias separam a operação de hoje, para frente ou para trás (a ordem "mais próxima"). */
export function distanciaDeHoje(operacao: Operacao, hoje = hojeIso()) {
  return Math.abs(diasEntre(hoje, operacao.date))
}

/** A pendente mais cedo, atrasadas incluídas (ainda não foram feitas). */
export function proximaOperacao(operacoes: readonly Operacao[]) {
  return operacoes
    .filter((o) => o.status === 'PENDING')
    .sort((a, b) => `${a.date} ${a.hora}`.localeCompare(`${b.date} ${b.hora}`))[0]
}

/** "Hoje, às 06:00", "Atrasada, era 01/10/2026" ou "20/11/2026, às 07:30". */
export function quandoAcontece(operacao: Operacao, hoje = hojeIso()) {
  if (operacao.date === hoje) return `Hoje, às ${operacao.hora}`
  if (operacao.date < hoje) return `Atrasada, era ${formatarData(operacao.date)}`
  return `${formatarData(operacao.date)}, às ${operacao.hora}`
}

/** Pendentes de hoje até `dias` à frente (a semana do agrônomo, por padrão). */
export function pendentesNosProximosDias(
  operacoes: readonly Operacao[],
  dias = 7,
  hoje = hojeIso(),
) {
  return operacoes.filter((o) => {
    if (o.status !== 'PENDING') return false
    const distancia = diasEntre(hoje, o.date)
    return distancia >= 0 && distancia <= dias
  })
}

/** Quantas operações atrasadas cada talhão tem (fieldId → quantidade); quem não tem, não entra. */
export function atrasadasPorTalhao(operacoes: readonly Operacao[], hoje = hojeIso()) {
  const contagem = new Map<number, number>()
  for (const o of operacoes) {
    if (estaAtrasada(o, hoje)) contagem.set(o.fieldId, (contagem.get(o.fieldId) ?? 0) + 1)
  }
  return contagem
}
