import type { SituacaoEstoque, TipoLancamento } from '@/api/tipos'

/** A situação sempre em texto: a cor do selo só reforça. */
export const SITUACAO: Record<
  SituacaoEstoque,
  { rotulo: string; variante: 'success' | 'warning' | 'destructive' }
> = {
  OK: { rotulo: 'Em estoque', variante: 'success' },
  BELOW_MINIMUM: { rotulo: 'Abaixo do mínimo', variante: 'warning' },
  OUT_OF_STOCK: { rotulo: 'Sem saldo', variante: 'destructive' },
}

export const ROTULO_LANCAMENTO: Record<TipoLancamento, string> = {
  ENTRY: 'Entrada',
  OUTPUT: 'Saída por operação',
  ADJUSTMENT: 'Ajuste',
  REVERSAL: 'Estorno de saída',
}
