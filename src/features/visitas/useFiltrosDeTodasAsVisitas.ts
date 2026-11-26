import { useMemo } from 'react'
import type { Talhao, Visita } from '@/api/tipos'
import type { FiltroDaLista } from '@/components/filtrosDaLista'
import { filtroDePeriodo, intervaloDoPeriodo } from '@/components/filtrosDeData'
import { useFiltrosNaUrl } from '@/components/useFiltrosNaUrl'

/**
 * Talhão e período da lista de todas as visitas, que o servidor filtra: as opções são
 * fixas (a tela só vê uma página), o endereço guarda a escolha (?vis-talhao=&vis-periodo=)
 * e `consulta` traduz a escolha no que a requisição pede (de, até e o talhão).
 */
export function useFiltrosDeTodasAsVisitas(talhaoPorId: ReadonlyMap<number, Talhao>) {
  const filtros = useMemo<FiltroDaLista<Visita>[]>(() => {
    const talhoes = [...talhaoPorId.values()]
      .map((t) => ({ valor: String(t.id), rotulo: t.name }))
      .sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR', { numeric: true }))
    return [
      {
        id: 'talhao',
        rotulo: 'Talhão',
        todas: 'Todos os talhões',
        opcoes: talhoes,
        valorDe: (v) => String(v.fieldId),
      },
      filtroDePeriodo<Visita>({
        dados: undefined,
        dataDe: (v) => v.date,
        periodos: ['mes', 'ultimos-30', 'ano'],
        opcoesFixas: true,
      }),
    ]
  }, [talhaoPorId])
  const { valores, mudar, limpar } = useFiltrosNaUrl(filtros, 'vis')
  const { de = '', ate = '' } = (valores.periodo && intervaloDoPeriodo(valores.periodo)) || {}
  const consulta = { de, ate, talhaoId: valores.talhao ?? '' }
  return { filtros, valores, mudar, limpar, consulta }
}
