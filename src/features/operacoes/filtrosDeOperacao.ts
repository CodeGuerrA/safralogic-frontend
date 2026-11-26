import type { Operacao } from '@/api/tipos'
import {
  filtrosUteis,
  opcoesComItens,
  type FiltroDaLista,
  type OrdenacaoDaLista,
} from '@/components/filtrosDaLista'
import { filtroDePeriodo } from '@/components/filtrosDeData'
import { APARENCIA_OPERACAO, TIPOS_OPERACAO } from './aparencia'
import { distanciaDeHoje, estaAtrasada } from './situacao'

/*
 * Filtros e ordens das listas de operações (aba do talhão, "sem safra" e safra
 * encerrada). Uma fonte só, para as três listas dizerem as mesmas palavras.
 */

const momento = (o: Operacao) => `${o.date} ${o.hora}`

export const ORDENACOES_DE_OPERACAO: readonly OrdenacaoDaLista<Operacao>[] = [
  {
    valor: 'recente',
    rotulo: 'Mais recente',
    comparar: (a, b) => momento(b).localeCompare(momento(a)),
  },
  {
    valor: 'proxima',
    rotulo: 'Mais próxima de hoje',
    comparar: (a, b) =>
      distanciaDeHoje(a) - distanciaDeHoje(b) || momento(a).localeCompare(momento(b)),
  },
  {
    valor: 'antiga',
    rotulo: 'Mais antiga',
    comparar: (a, b) => momento(a).localeCompare(momento(b)),
  },
  {
    valor: 'tipo',
    rotulo: 'Tipo A–Z',
    comparar: (a, b) =>
      APARENCIA_OPERACAO[a.type].rotulo.localeCompare(
        APARENCIA_OPERACAO[b.type].rotulo,
        'pt-BR',
      ) || momento(b).localeCompare(momento(a)),
  },
]

/**
 * Tipo, situação e período. Na safra encerrada o prazo não corre mais, então
 * `comAtraso` é falso e "Atrasada" não existe (a pendente é só "Pendente").
 */
export function criarFiltrosDeOperacao(
  dados: readonly Operacao[] | undefined,
  comAtraso = true,
): FiltroDaLista<Operacao>[] {
  const lista = dados ?? []
  const situacaoDe = (o: Operacao) =>
    o.status === 'COMPLETED'
      ? 'finalizada'
      : comAtraso && estaAtrasada(o)
        ? 'atrasada'
        : 'pendente'
  return filtrosUteis<Operacao>([
    {
      id: 'tipo',
      rotulo: 'Tipo',
      todas: 'Todos os tipos',
      opcoes: opcoesComItens(
        TIPOS_OPERACAO.map((t) => ({ valor: t, rotulo: APARENCIA_OPERACAO[t].rotulo })),
        lista,
        (o, valor) => o.type === valor,
      ),
      valorDe: (o) => o.type,
    },
    {
      id: 'situacao',
      rotulo: 'Situação',
      todas: 'Todas as situações',
      opcoes: opcoesComItens(
        [
          { valor: 'pendente', rotulo: 'Pendente' },
          ...(comAtraso ? [{ valor: 'atrasada', rotulo: 'Atrasada' }] : []),
          { valor: 'finalizada', rotulo: 'Finalizada' },
        ],
        lista,
        (o, valor) => situacaoDe(o) === valor,
      ),
      valorDe: situacaoDe,
    },
    filtroDePeriodo({
      dados: lista,
      dataDe: (o) => o.date,
      periodos: ['mes', 'proximos-30', 'ultimos-30'],
    }),
  ])
}
