import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { MapPin, Plus } from 'lucide-react'
import { listarFazendas, listarProdutores, listarTalhoes } from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'
import { formatarArea } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'

/** Fazenda com os dados que a tela mostra mas que vêm de outros recursos. */
interface FazendaNaTela extends Fazenda {
  produtor: string
  areaTotal: number
}

export function FazendasPage() {
  const navigate = useNavigate()

  const [fazendas, produtores, talhoes] = useQueries({
    queries: [
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
    ],
  })

  const erro = fazendas.error ?? produtores.error ?? talhoes.error

  /*
   * Join no cliente: a fazenda traz producerId, não o produtor. A área total
   * também não existe no backend — é a soma dos talhões dela.
   *
   * O total de talhões, esse SIM vem pronto (FarmResponse.fieldCount), então
   * não é recontado aqui.
   */
  const linhas = useMemo<FazendaNaTela[]>(() => {
    const nomePorProdutor = new Map((produtores.data ?? []).map((p) => [p.id, p.name]))

    const areaPorFazenda = new Map<number, number>()
    for (const t of talhoes.data ?? []) {
      areaPorFazenda.set(t.farmId, (areaPorFazenda.get(t.farmId) ?? 0) + t.area)
    }

    return (fazendas.data ?? []).map((f) => ({
      ...f,
      produtor: nomePorProdutor.get(f.producerId) ?? '—',
      areaTotal: areaPorFazenda.get(f.id) ?? 0,
    }))
  }, [fazendas.data, produtores.data, talhoes.data])

  const colunas = useMemo<ColumnDef<FazendaNaTela, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Fazenda',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar nome={row.original.name} />
            <span className="font-medium">{row.original.name}</span>
          </div>
        ),
      },
      {
        accessorKey: 'produtor',
        header: 'Produtor',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.produtor}</span>
        ),
      },
      {
        id: 'local',
        header: 'Cidade / UF',
        accessorFn: (f) => `${f.city ?? ''} ${f.state ?? ''}`.trim(),
        cell: ({ row }) => {
          const { city, state } = row.original
          if (!city && !state) return <span className="text-muted-foreground">—</span>
          return (
            <span className="text-muted-foreground inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              {[city, state].filter(Boolean).join(' / ')}
            </span>
          )
        },
      },
      {
        accessorKey: 'fieldCount',
        header: 'Talhões',
        cell: ({ row }) => (
          <span className="bg-primary-subtle text-accent-foreground rounded-full px-2.5 py-1 text-xs font-semibold">
            {row.original.fieldCount}
          </span>
        ),
      },
      {
        accessorKey: 'areaTotal',
        header: 'Área total',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.areaTotal > 0 ? formatarArea(row.original.areaTotal) : '—'}
          </span>
        ),
      },
    ],
    [],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar as fazendas"
        mensagem={erro.message}
        aoTentarDeNovo={() => {
          void fazendas.refetch()
          void produtores.refetch()
          void talhoes.refetch()
        }}
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {fazendas.data
            ? `${fazendas.data.length} fazenda${fazendas.data.length === 1 ? '' : 's'} cadastrada${fazendas.data.length === 1 ? '' : 's'}`
            : 'Carregando...'}
        </p>
        <Button>
          <Plus aria-hidden />
          Nova fazenda
        </Button>
      </div>

      <TabelaDados
        dados={linhas}
        colunas={colunas}
        carregando={fazendas.isPending}
        placeholderBusca="Buscar por fazenda, produtor ou cidade..."
        aoClicarLinha={(fazenda) => navigate(`/fazendas/${fazenda.id}`)}
        acoes={(fazenda) => <AcoesLinha descricao={fazenda.name} />}
        vazio={{
          titulo: 'Nenhuma fazenda cadastrada',
          descricao: 'Cada fazenda pertence a um produtor e agrupa os talhões dele.',
          acao: (
            <Button>
              <Plus aria-hidden />
              Cadastrar a primeira
            </Button>
          ),
        }}
      />
    </div>
  )
}
