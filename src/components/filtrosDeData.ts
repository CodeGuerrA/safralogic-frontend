import { intervaloDoMes, somarDias } from '@/lib/datas'
import { hojeIso } from '@/relogio'
import { opcoesComItens, type FiltroDaLista } from '@/components/filtrosDaLista'

/*
 * Filtros de data das listas (operações, visitas, laudos, safras), uma só regra para
 * todas: as opções são fixas, mas só aparecem as que algum item tem.
 */

export type PeriodoPredefinido = 'mes' | 'proximos-30' | 'ultimos-30' | 'ano'

const ROTULO_DO_PERIODO: Record<PeriodoPredefinido, string> = {
  mes: 'Este mês',
  'proximos-30': 'Próximos 30 dias',
  'ultimos-30': 'Últimos 30 dias',
  ano: 'Este ano',
}

/** Primeiro e último dia do período (datas ISO). "Próximos" e "últimos" incluem hoje. */
export function intervaloDoPeriodo(
  periodo: string,
  hoje = hojeIso(),
): { de: string; ate: string } | null {
  switch (periodo) {
    case 'mes':
      return intervaloDoMes(hoje)
    case 'ano':
      return { de: `${hoje.slice(0, 4)}-01-01`, ate: `${hoje.slice(0, 4)}-12-31` }
    case 'proximos-30':
      return { de: hoje, ate: somarDias(hoje, 30) }
    case 'ultimos-30':
      return { de: somarDias(hoje, -30), ate: hoje }
    default:
      return null
  }
}

/** A data ISO cai no período? */
export function dentroDoPeriodo(
  data: string,
  periodo: string,
  hoje = hojeIso(),
): boolean {
  const intervalo = intervaloDoPeriodo(periodo, hoje)
  return intervalo !== null && data >= intervalo.de && data <= intervalo.ate
}

/** Período por opções fixas; as que nenhum item tem ficam de fora. */
export function filtroDePeriodo<T>({
  dados,
  dataDe,
  periodos,
  opcoesFixas = false,
  hoje = hojeIso(),
}: {
  readonly dados: readonly T[] | undefined
  /** Data ISO (AAAA-MM-DD) do item. */
  readonly dataDe: (item: T) => string
  readonly periodos: readonly PeriodoPredefinido[]
  /** Lista que o servidor filtra: não dá para conferir os itens, então todas as opções valem. */
  readonly opcoesFixas?: boolean
  readonly hoje?: string
}): FiltroDaLista<T> {
  const passa = (item: T, valor: string) => dentroDoPeriodo(dataDe(item), valor, hoje)
  return {
    id: 'periodo',
    rotulo: 'Período',
    todas: 'Qualquer data',
    opcoes: opcoesFixas
      ? periodos.map((p) => ({ valor: p, rotulo: ROTULO_DO_PERIODO[p] }))
      : opcoesComItens(
          periodos.map((p) => ({ valor: p, rotulo: ROTULO_DO_PERIODO[p] })),
          dados ?? [],
          passa,
        ),
    passa,
  }
}

/** Ano da data, do mais novo ao mais antigo; só os anos que existem na lista. */
export function filtroDeAno<T>({
  dados,
  dataDe,
}: {
  readonly dados: readonly T[] | undefined
  readonly dataDe: (item: T) => string
}): FiltroDaLista<T> {
  const anos = [...new Set((dados ?? []).map((i) => dataDe(i).slice(0, 4)))]
    .filter(Boolean)
    .sort()
    .reverse()
  return {
    id: 'ano',
    rotulo: 'Ano',
    todas: 'Todos os anos',
    opcoes: anos.map((a) => ({ valor: a, rotulo: a })),
    valorDe: (item) => dataDe(item).slice(0, 4),
  }
}
