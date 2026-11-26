import type { Ciclo, ResultadoDaSafra } from '@/api/tipos'
import {
  filtrosUteis,
  opcoesComItens,
  type FiltroDaLista,
  type OrdenacaoDaLista,
} from '@/components/filtrosDaLista'
import { filtroDeAno } from '@/components/filtrosDeData'

/*
 * Filtros e ordens das listas de safras do talhão: a aba Safras e o comparativo. Uma
 * fonte só, para as duas dizerem as mesmas palavras e ordenarem do mesmo jeito.
 */

/** O que as duas listas têm em comum: a cultura e o início da safra. */
interface SafraDaLista {
  readonly culture: string
  readonly startDate: string
}

export const ORDENACOES_DE_SAFRA: readonly OrdenacaoDaLista<SafraDaLista>[] = [
  {
    valor: 'recente',
    rotulo: 'Mais recente',
    comparar: (a, b) => b.startDate.localeCompare(a.startDate),
  },
  {
    valor: 'antiga',
    rotulo: 'Mais antiga',
    comparar: (a, b) => a.startDate.localeCompare(b.startDate),
  },
]

/** Cultura: soja e milho têm produtividades de ordem diferente, e a comparação pede separá-las. */
export function filtroDeCultura<T extends SafraDaLista>(
  dados: readonly T[] | undefined,
): FiltroDaLista<T> {
  const culturas = [...new Set((dados ?? []).map((s) => s.culture?.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .map((c) => ({ valor: c, rotulo: c }))
  return {
    id: 'cultura',
    rotulo: 'Cultura',
    todas: 'Todas as culturas',
    opcoes: culturas,
    valorDe: (s) => s.culture?.trim() ?? '',
  }
}

/** Aba Safras: cultura, situação e ano de início; só o que existe na lista. */
export function criarFiltrosDeSafra(dados: readonly Ciclo[]): FiltroDaLista<Ciclo>[] {
  return filtrosUteis<Ciclo>([
    filtroDeCultura(dados),
    {
      id: 'situacao',
      rotulo: 'Situação',
      todas: 'Todas as situações',
      opcoes: opcoesComItens(
        [
          { valor: 'ACTIVE', rotulo: 'Em andamento' },
          { valor: 'COMPLETED', rotulo: 'Encerrada' },
        ],
        dados,
        (c, valor) => c.status === valor,
      ),
      valorDe: (c) => c.status,
    },
    filtroDeAno({ dados, dataDe: (c) => c.startDate }),
  ])
}

/** Comparativo: só a cultura, que é o que separa produtividades comparáveis. */
export function criarFiltrosDoComparativo(
  dados: readonly ResultadoDaSafra[] | undefined,
): FiltroDaLista<ResultadoDaSafra>[] {
  return filtrosUteis<ResultadoDaSafra>([filtroDeCultura(dados)])
}
