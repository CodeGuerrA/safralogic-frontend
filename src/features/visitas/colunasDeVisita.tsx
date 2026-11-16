import type { ColumnDef } from '@tanstack/react-table'
import type { Visita } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { Badge } from '@/components/ui/badge'

/** Colunas da lista de visitas do talhão, a mesma na safra em andamento e na encerrada. */
export const COLUNAS_DE_VISITA: ColumnDef<Visita, unknown>[] = [
  { accessorKey: 'title', header: 'Visita' },
  {
    id: 'data',
    header: 'Data',
    // A busca enxerga o que a pessoa lê (17/08/2026), não o ISO.
    accessorFn: (v) => `${formatarData(v.date)} ${v.horaInicio}`,
    cell: ({ row }) => (
      <span className="tabular-nums">
        {formatarData(row.original.date)} às {row.original.horaInicio}
      </span>
    ),
  },
  {
    id: 'situacao',
    header: 'Status',
    accessorFn: (v) => (v.status === 'FINALIZED' ? 'Finalizada' : 'Em andamento'),
    cell: ({ row }) =>
      row.original.status === 'FINALIZED' ? (
        <Badge variant="success">Finalizada</Badge>
      ) : (
        <Badge variant="warning">Em andamento</Badge>
      ),
  },
]
