import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { ArrowLeft, MapPin, Pencil, Sprout, Trash2, UserRound } from 'lucide-react'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  excluirFazenda,
} from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarArea } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'

/**
 * Perfil da fazenda + talhões dela.
 *
 * Mesmo padrão de ProdutorDetalhePage: join no cliente sobre as listagens já
 * cacheadas (mesma queryKey), sem endpoint novo e sem refetch ao vir de
 * dentro do app.
 */
export function FazendaDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const fazendaId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [fazendas, produtores, talhoes] = useQueries({
    queries: [
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
    ],
  })

  const erro = fazendas.error ?? produtores.error ?? talhoes.error
  const carregando = fazendas.isPending

  const fazenda = fazendas.data?.find((f) => f.id === fazendaId)
  const produtor = produtores.data?.find((p) => p.id === fazenda?.producerId)

  const [editarAberto, setEditarAberto] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!fazenda) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirFazenda(fazenda.id)
      await queryClient.invalidateQueries({ queryKey: ['fazendas'] })
      navigate(fazenda.producerId ? `/produtores/${fazenda.producerId}` : '/fazendas')
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir a fazenda.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  const talhoesDaFazenda = useMemo<Talhao[]>(
    () => (talhoes.data ?? []).filter((t) => t.farmId === fazendaId),
    [talhoes.data, fazendaId],
  )

  const colunas = useMemo<ColumnDef<Talhao, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Talhão',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: 'area',
        header: 'Área',
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarArea(row.original.area)}</span>
        ),
      },
      {
        accessorKey: 'crop',
        header: 'Cultura atual',
        cell: ({ row }) =>
          row.original.crop ? (
            <span className="bg-success-subtle text-success-strong inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
              <Sprout className="size-3.5" aria-hidden />
              {row.original.crop}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">Sem cultura</span>
          ),
      },
    ],
    [],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar a fazenda"
        mensagem={erro.message}
        aoTentarDeNovo={() => {
          void fazendas.refetch()
          void produtores.refetch()
          void talhoes.refetch()
        }}
      />
    )
  }

  if (!carregando && !fazenda) {
    return (
      <div className="border-border bg-card grid min-h-[45vh] place-items-center rounded-xl border border-dashed">
        <div className="max-w-sm px-6 text-center">
          <h2 className="text-lg font-semibold">Fazenda não encontrada</h2>
          <p className="text-muted-foreground mt-1.5 text-sm">
            Ela pode ter sido removida ou o link está incorreto.
          </p>
          <Button onClick={() => navigate('/fazendas')} className="mt-5">
            <ArrowLeft aria-hidden />
            Voltar para fazendas
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Link
        to={fazenda?.producerId ? `/produtores/${fazenda.producerId}` : '/fazendas'}
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {produtor?.name ?? 'Fazendas'}
      </Link>

      <div className="border-border bg-card rounded-xl border p-5 shadow-sm sm:p-6">
        {carregando ? (
          <div className="flex items-center gap-4">
            <Skeleton className="size-14 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar nome={fazenda!.name} className="size-14 text-base" />
                <div>
                  <h2 className="text-lg font-semibold">{fazenda!.name}</h2>
                  {produtor && (
                    <Link
                      to={`/produtores/${produtor.id}`}
                      className="text-muted-foreground hover:text-primary inline-flex items-center gap-1.5 text-sm transition-colors"
                    >
                      <UserRound className="size-3.5" aria-hidden />
                      {produtor.name}
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditarAberto(true)}
                >
                  <Pencil aria-hidden />
                  Editar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setExcluirAberto(true)}
                >
                  <Trash2 aria-hidden />
                  Excluir
                </Button>
              </div>
            </div>

            <dl className="border-border mt-5 grid grid-cols-1 gap-4 border-t pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground text-xs">Cidade / UF</dt>
                <dd>
                  {fazenda!.city || fazenda!.state ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 shrink-0" aria-hidden />
                      {[fazenda!.city, fazenda!.state].filter(Boolean).join(' / ')}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Talhões</dt>
                <dd className="tabular-nums">{fazenda!.fieldCount}</dd>
              </div>
            </dl>
          </>
        )}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">
          Talhões
          {!carregando && (
            <span className="text-muted-foreground ml-1.5 font-normal">
              ({talhoesDaFazenda.length})
            </span>
          )}
        </h3>
        <TabelaDados
          dados={talhoesDaFazenda}
          colunas={colunas}
          carregando={talhoes.isPending}
          placeholderBusca="Buscar por talhão ou cultura..."
          vazio={{
            titulo: 'Nenhum talhão cadastrado',
            descricao: 'Cadastre o primeiro talhão desta fazenda.',
          }}
        />
      </div>

      {fazenda && (
        <>
          <FazendaFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            fazenda={fazenda}
            aoSalvar={() => {}}
          />

          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir fazenda"
            descricao={
              <>
                Deseja realmente excluir <strong>{fazenda.name}</strong>? Esta ação
                excluirá todos os talhões e dados associados a ela e não pode ser
                desfeita.
              </>
            }
            aoConfirmar={confirmarExclusao}
            excluindo={excluindo}
            erro={erroExclusao}
          />
        </>
      )}
    </div>
  )
}
