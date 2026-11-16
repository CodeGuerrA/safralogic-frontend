import type { LinhaResumo } from '@/components/ui/modal-padrao'
import { formatarMoeda } from '@/lib/formatadores'

/** Soma de valores em reais, em centavos: 0,1 + 0,2 dá 0,3 e não 0,30000000000000004. */
export function somaDosCustos(custos: readonly number[]): number {
  return custos.reduce((soma, c) => soma + Math.round(c * 100), 0) / 100
}

interface EntradaDoCusto {
  /** O que a pessoa digitou no campo de custo; indefinido quando está em branco. */
  readonly informado: number | undefined
  /** O custo de cada insumo do estoque na operação (quantidade vezes o custo médio). */
  readonly insumos: readonly number[]
  /** No agendamento o valor dos insumos é previsto: sai pelo custo médio de hoje. */
  readonly previsto?: boolean
}

/**
 * As linhas de custo do resumo da operação, um dado por linha com nome. O custo dos insumos entra no custo da
 * safra ao finalizar, somado ao informado; por isso, com insumo, o resumo mostra os dois e o total. Sem insumo,
 * só o informado: não há o que somar.
 */
export function linhasDoCusto({ informado, insumos, previsto = false }: EntradaDoCusto): LinhaResumo[] {
  const custoInformado: LinhaResumo = {
    rotulo: 'Custo informado',
    valor: informado === undefined ? undefined : formatarMoeda(informado),
    vazio: 'Sem custo informado',
  }
  if (insumos.length === 0) return [custoInformado]
  const doEstoque = somaDosCustos(insumos)
  return [
    custoInformado,
    {
      rotulo: previsto ? 'Insumos do estoque (previsto)' : 'Insumos do estoque',
      valor: formatarMoeda(doEstoque),
      vazio: '',
    },
    {
      rotulo: previsto ? 'Custo total previsto' : 'Custo total da operação',
      valor: formatarMoeda(somaDosCustos([informado ?? 0, doEstoque])),
      vazio: '',
    },
  ]
}
