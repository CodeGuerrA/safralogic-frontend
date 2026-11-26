import type { SeverityLevel, Visita } from '@/api/tipos'
import {
  filtrosUteis,
  opcoesComItens,
  type FiltroDaLista,
  type OrdenacaoDaLista,
} from '@/components/filtrosDaLista'
import { filtroDePeriodo } from '@/components/filtrosDeData'

/*
 * Filtros e ordens das listas de visitas do talhão (aba e safra encerrada). A lista
 * de todos os talhões, paginada no servidor, tem os próprios (VisitasDeTodosTalhoes).
 */

const momento = (v: Visita) => `${v.date} ${v.horaInicio}`

export const ORDENACOES_DE_VISITA: readonly OrdenacaoDaLista<Visita>[] = [
  {
    valor: 'recente',
    rotulo: 'Mais recente',
    comparar: (a, b) => momento(b).localeCompare(momento(a)),
  },
  {
    valor: 'antiga',
    rotulo: 'Mais antiga',
    comparar: (a, b) => momento(a).localeCompare(momento(b)),
  },
  {
    valor: 'titulo',
    rotulo: 'Título A–Z',
    comparar: (a, b) => a.title.localeCompare(b.title, 'pt-BR', { numeric: true }),
  },
]

const ORDEM_DA_GRAVIDADE: readonly SeverityLevel[] = ['SEVERO', 'MODERADO', 'LEVE']
const ROTULO_DA_GRAVIDADE: Record<SeverityLevel, string> = {
  SEVERO: 'Severo',
  MODERADO: 'Moderado',
  LEVE: 'Leve',
}
const SEM_DIAGNOSTICO = 'sem-diagnostico'

/** O mais grave dos itens do diagnóstico da visita; sem itens, "sem diagnóstico". */
function gravidadeDa(visita: Visita): string {
  const niveis = (visita.diagnosticItems ?? []).map((i) => i.nivel)
  return ORDEM_DA_GRAVIDADE.find((n) => niveis.includes(n)) ?? SEM_DIAGNOSTICO
}

export function criarFiltrosDeVisita(
  dados: readonly Visita[] | undefined,
): FiltroDaLista<Visita>[] {
  const lista = dados ?? []
  return filtrosUteis<Visita>([
    {
      id: 'situacao',
      rotulo: 'Situação',
      todas: 'Todas as situações',
      opcoes: opcoesComItens(
        [
          { valor: 'OPEN', rotulo: 'Em andamento' },
          { valor: 'FINALIZED', rotulo: 'Finalizada' },
        ],
        lista,
        (v, valor) => v.status === valor,
      ),
      valorDe: (v) => v.status,
    },
    {
      id: 'gravidade',
      rotulo: 'Gravidade',
      todas: 'Todas as gravidades',
      opcoes: opcoesComItens(
        [
          ...ORDEM_DA_GRAVIDADE.map((n) => ({ valor: n, rotulo: ROTULO_DA_GRAVIDADE[n] })),
          { valor: SEM_DIAGNOSTICO, rotulo: 'Sem diagnóstico' },
        ],
        lista,
        (v, valor) => gravidadeDa(v) === valor,
      ),
      valorDe: gravidadeDa,
    },
    filtroDePeriodo({
      dados: lista,
      dataDe: (v) => v.date,
      periodos: ['mes', 'ultimos-30', 'ano'],
    }),
  ])
}
