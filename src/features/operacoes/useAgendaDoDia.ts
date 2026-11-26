import { useMemo } from 'react'
import type { Talhao } from '@/features/talhoes/data/lista'
import type { Operacao } from '@/features/operacoes/data/consultas'
import { diasEntre } from '@/lib/datas'
import { hojeIso } from '@/relogio'

/** Ordem da agenda: dia e, dentro do dia, a hora. */
const porDataEHora = (a: Operacao, b: Operacao) =>
  `${a.date} ${a.hora}`.localeCompare(`${b.date} ${b.hora}`)

/**
 * O que a agenda mostra, derivado das operações e dos talhões já em memória: o que é para
 * hoje (com as atrasadas), o que vem nos próximos 7 dias e o mapa de talhões.
 *
 * O backend é REST puro e não devolve objeto aninhado: a operação traz fieldId, não o talhão.
 * O join é no cliente, via mapa memoizado em vez de remontado a cada render.
 */
export function useAgendaDoDia(
  operacoes: Operacao[] | undefined,
  talhoes: Talhao[] | undefined,
) {
  const talhaoPorId = useMemo(() => {
    const mapa = new Map<number, Talhao>()
    for (const t of talhoes ?? []) mapa.set(t.id, t)
    return mapa
  }, [talhoes])

  const hoje = hojeIso()
  const pendentes = (operacoes ?? []).filter((o) => o.status === 'PENDING')
  const paraHoje = pendentes.filter((o) => o.date <= hoje).sort(porDataEHora)
  const atrasadas = paraHoje.filter((o) => o.date < hoje).length
  const proximosDias = pendentes
    .filter((o) => {
      const dias = diasEntre(hoje, o.date)
      return dias >= 1 && dias <= 7
    })
    .sort(porDataEHora)

  return { hoje, talhaoPorId, pendentes, paraHoje, atrasadas, proximosDias }
}
