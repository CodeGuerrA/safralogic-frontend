import type { TipoOperacao } from '@/api/tipos'
import { linhasDoCusto } from '@/features/estoque/custoDaOperacao'
import { formatarArea, formatarData } from '@/lib/formatadores'
import { APARENCIA_OPERACAO } from './aparencia'
import { lerCusto } from './custo'

export interface EscolhasDaOperacao {
  readonly tipo?: TipoOperacao
  readonly rotuloTalhao: string
  readonly talhaoDaPagina: boolean
  readonly temTalhao: boolean
  readonly data?: string
  readonly hora?: string
  readonly area?: number
  /** Texto do campo de custo, como digitado. */
  readonly custo?: string
  /** Custo previsto de cada insumo do estoque já com quantidade válida (vazio na colheita, que não baixa estoque). */
  readonly custosDosInsumos?: readonly number[]
}

/**
 * Resumo ao lado do formulário e quantos obrigatórios faltam: os do schema
 * (o tipo já nasce preenchido) mais o talhão, que fica fora do formulário mas é
 * necessário para salvar.
 */
export function resumoDaOperacao(e: EscolhasDaOperacao) {
  const area =
    e.area !== undefined && Number.isFinite(e.area) && e.area > 0 ? e.area : undefined
  const quando = [e.data ? formatarData(e.data) : '', e.hora ? `às ${e.hora}` : '']
    .filter(Boolean)
    .join(' ')
  const faltam = [e.temTalhao, !!e.data, !!e.hora, area !== undefined].filter(
    (ok) => !ok,
  ).length
  const custoLido = lerCusto(e.custo ?? '')
  const linhas = [
    {
      rotulo: 'Tipo',
      valor: e.tipo ? APARENCIA_OPERACAO[e.tipo].rotulo : undefined,
      vazio: 'Escolha o tipo',
    },
    {
      rotulo: 'Talhão',
      valor: e.rotuloTalhao || (e.talhaoDaPagina ? 'Talhão desta página' : undefined),
      vazio: 'Escolha a fazenda e o talhão',
    },
    { rotulo: 'Data e horário', valor: quando, vazio: 'Escolha a data e o horário' },
    {
      rotulo: 'Área',
      valor: area === undefined ? undefined : formatarArea(area),
      vazio: 'Digite a área em hectares',
    },
    ...linhasDoCusto({
      informado: custoLido.tipo === 'valor' ? custoLido.valor : undefined,
      insumos: e.custosDosInsumos ?? [],
      previsto: true,
    }),
    {
      rotulo: 'Depois de salvar',
      valor: 'A operação entra na agenda e no talhão como pendente.',
      vazio: '',
    },
  ]
  return { faltam, linhas }
}
