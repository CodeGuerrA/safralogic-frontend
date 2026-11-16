import type { ColumnDef } from '@tanstack/react-table'
import { SituacaoRelatorio } from '@/features/relatorios/SituacaoRelatorio'
import type { RelatorioNaTela } from '@/features/relatorios/useReferenciasDosRelatorios'
import { formatarDataHora } from '@/lib/formatadores'

/** As colunas da lista: o que cada relatório mostra, e quais somem no celular. */
export const COLUNAS_DOS_RELATORIOS: ColumnDef<RelatorioNaTela, unknown>[] = [
  {
    accessorKey: 'rotulo',
    header: 'Relatório',
    cell: ({ row }) => <span className="font-medium">{row.original.rotulo}</span>,
  },
  {
    accessorKey: 'talhao',
    header: 'Talhão',
  },
  {
    accessorKey: 'safra',
    header: 'Safra',
    meta: { celular: 'oculta' },
    cell: ({ row }) =>
      row.original.safra || <span className="text-muted-foreground">Sem safra</span>,
  },
  {
    accessorKey: 'status',
    header: 'Situação',
    cell: ({ row }) => <SituacaoRelatorio relatorio={row.original} />,
  },
  {
    accessorKey: 'createdAt',
    header: 'Pedido em',
    cell: ({ row }) => (
      <span className="tabular-nums">{formatarDataHora(row.original.createdAt)}</span>
    ),
  },
  {
    accessorKey: 'generatedByName',
    header: 'Responsável',
    meta: { celular: 'oculta' },
  },
]
