import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { listarResultadosDoTalhao } from '@/api/recursos'
import type { ResultadoDaSafra } from '@/api/tipos'
import { useMemo, type ReactNode } from 'react'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { formatarCasas, formatarMoeda } from '@/lib/formatadores'
import { ORDENACOES_DE_SAFRA, criarFiltrosDoComparativo } from './filtrosDeSafra'

/** Número da conta, ou o traço com o motivo escrito para o leitor de tela. */
function Numero({
  valor,
  texto,
}: {
  readonly valor: unknown
  readonly texto: (n: number) => string
}): ReactNode {
  if (typeof valor !== 'number') {
    return (
      <span className="text-muted-foreground">
        <span aria-hidden>—</span>
        <span className="sr-only">Sem dado</span>
      </span>
    )
  }
  return <span className="tabular-nums">{texto(valor)}</span>
}

const COLUNAS: ColumnDef<ResultadoDaSafra, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Safra',
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  {
    // Soja e milho têm produtividades de ordem diferente: sem a cultura ao lado, a
    // comparação de sc/ha entre elas engana.
    accessorKey: 'culture',
    header: 'Cultura',
    meta: { celular: 'oculta' },
  },
  {
    id: 'produtividade',
    header: 'Produtividade',
    accessorFn: (r) => r.productivityBagsPerHectare,
    cell: ({ row }) => (
      <Numero
        valor={row.original.productivityBagsPerHectare}
        texto={(n) => `${formatarCasas(n, 2)} sc/ha`}
      />
    ),
  },
  {
    id: 'custoHa',
    header: 'Custo/ha',
    accessorFn: (r) => r.costPerHectare,
    cell: ({ row }) => (
      <Numero valor={row.original.costPerHectare} texto={formatarMoeda} />
    ),
  },
  {
    id: 'custoSaca',
    header: 'Custo/saca',
    accessorFn: (r) => r.costPerBag,
    meta: { celular: 'oculta' },
    cell: ({ row }) => <Numero valor={row.original.costPerBag} texto={formatarMoeda} />,
  },
  {
    id: 'receita',
    header: 'Receita',
    accessorFn: (r) => r.grossRevenue,
    meta: { celular: 'oculta' },
    cell: ({ row }) => <Numero valor={row.original.grossRevenue} texto={formatarMoeda} />,
  },
  {
    id: 'lucro',
    header: 'Lucro',
    accessorFn: (r) => r.operationalProfit,
    cell: ({ row }) => (
      <Numero valor={row.original.operationalProfit} texto={formatarMoeda} />
    ),
  },
]

/**
 * "Comparar safras": uma linha por safra do talhão, da mais recente para a mais
 * antiga. Só existe com duas ou mais safras; com uma só não há o que comparar.
 */
export function ComparativoDeSafras({
  talhaoId,
  totalDeSafras,
}: {
  readonly talhaoId: number
  readonly totalDeSafras: number
}) {
  const habilitado = totalDeSafras >= 2
  const resultados = useQuery({
    queryKey: ['resultados-do-talhao', talhaoId],
    queryFn: () => listarResultadosDoTalhao(talhaoId),
    enabled: habilitado,
  })
  const filtros = useMemo(
    () => criarFiltrosDoComparativo(resultados.data),
    [resultados.data],
  )

  if (!habilitado) return null
  if (resultados.isError) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o comparativo das safras"
        erro={resultados.error}
        aoTentarDeNovo={() => void resultados.refetch()}
      />
    )
  }
  if (!resultados.isPending && (resultados.data?.length ?? 0) < 2) return null

  return (
    <section aria-label="Comparar safras" className="space-y-4">
      <h3 className="text-secao font-semibold">Comparar safras</h3>
      <TabelaDados
        dados={resultados.data}
        colunas={COLUNAS}
        carregando={resultados.isPending}
        placeholderBusca="Buscar safra"
        rotuloBusca="Buscar pelo nome da safra"
        chaveUrl="comp"
        filtros={filtros}
        ordenacoes={ORDENACOES_DE_SAFRA}
        substantivo={{ feminino: true, singular: 'safra', plural: 'safras' }}
      />
    </section>
  )
}
