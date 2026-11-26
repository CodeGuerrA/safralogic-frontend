import type { ColumnDef } from '@tanstack/react-table'
import type { Operacao } from '@/api/tipos'
import { formatarArea, formatarData } from '@/lib/formatadores'
import { Badge } from '@/components/ui/badge'
import { SeloOperacao } from './SeloOperacao'
import { APARENCIA_OPERACAO } from './aparencia'
import { estaAtrasada } from './situacao'

/**
 * Colunas da lista de operações do talhão, a mesma na safra em andamento e na encerrada.
 * Na safra encerrada "Atrasada" não faz sentido: o prazo
 * não corre mais, então a pendente aparece só como "Pendente".
 */
function criarColunasDeOperacao(comAtraso: boolean): ColumnDef<Operacao, unknown>[] {
  return [
    {
      id: 'type',
      header: 'Tipo',
      // A busca enxerga o nome escrito ("Plantio"), não o código da API.
      accessorFn: (op) => APARENCIA_OPERACAO[op.type].rotulo,
      cell: ({ row }) => <SeloOperacao tipo={row.original.type} />,
    },
    {
      id: 'date',
      header: 'Data',
      accessorFn: (op) => `${formatarData(op.date)} ${op.hora}`,
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatarData(row.original.date)} às {row.original.hora}
        </span>
      ),
    },
    {
      accessorKey: 'area',
      header: 'Área',
      meta: { celular: 'oculta' },
      cell: ({ row }) => (
        <span className="tabular-nums">{formatarArea(row.original.area)}</span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) =>
        row.original.status === 'COMPLETED' ? (
          <Badge variant="success">Finalizada</Badge>
        ) : comAtraso && estaAtrasada(row.original) ? (
          <Badge variant="destructive">Atrasada</Badge>
        ) : (
          <Badge variant="warning">Pendente</Badge>
        ),
    },
  ]
}

export const COLUNAS_DE_OPERACAO = criarColunasDeOperacao(true)

/** "Plantio de 12/11/2026": o nome da linha que as ações dela leem para o leitor de tela. */
export function descricaoDaOperacao(operacao: Operacao): string {
  return `${APARENCIA_OPERACAO[operacao.type].rotulo} de ${formatarData(operacao.date)}`
}
export const COLUNAS_DE_OPERACAO_SEM_ATRASO = criarColunasDeOperacao(false)
