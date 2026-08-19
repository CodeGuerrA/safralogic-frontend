import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { ArrowLeft, MapPin, Pencil, Plus, Sprout, Trash2 } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyTitle, EmptyDescription } from '@/components/ui/empty'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'
import { LocalizacaoDialog } from '@/features/fazendas/LocalizacaoDialog'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'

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
  const [localizacaoAberto, setLocalizacaoAberto] = useState(false)
  const [novoTalhaoAberto, setNovoTalhaoAberto] = useState(false)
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
            <Badge variant="success">
              <Sprout className="size-3.5" aria-hidden />
              {row.original.crop}
            </Badge>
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
      <Empty className="min-h-[45vh]">
        <EmptyContent>
          <EmptyTitle className="mt-0 text-lg">Fazenda não encontrada</EmptyTitle>
          <EmptyDescription>Ela pode ter sido removida ou o link está incorreto.</EmptyDescription>
          <Button onClick={() => navigate('/fazendas')} className="mt-5">
            <ArrowLeft aria-hidden />
            Voltar para fazendas
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <div className="space-y-5">
      <CabecalhoDetalhe
        itensBreadcrumb={[
          {
            rotulo: produtor?.name ?? 'Fazendas',
            para: produtor ? `/produtores/${produtor.id}` : '/fazendas',
          },
          { rotulo: fazenda?.name ?? '' },
        ]}
        nome={fazenda?.name ?? ''}
        carregando={carregando}
        acoes={
          <>
            <Button variant="secondary" size="sm" onClick={() => setEditarAberto(true)}>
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
          </>
        }
      />

      {!carregando && (
        <Card>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <div>
              <dt className="text-muted-foreground text-xs">Localização</dt>
              <dd>
                {fazenda!.latitude !== null && fazenda!.longitude !== null ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    <span className="tabular-nums">
                      {fazenda!.latitude.toFixed(6)}, {fazenda!.longitude.toFixed(6)}
                    </span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Não definida</span>
                )}{' '}
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0"
                  onClick={() => setLocalizacaoAberto(true)}
                >
                  {fazenda!.latitude !== null ? 'Editar localização' : 'Marcar localização'}
                </Button>
              </dd>
            </div>
          </dl>
        </Card>
      )}

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">
            Talhões
            {!carregando && (
              <span className="text-muted-foreground ml-1.5 font-normal">
                ({talhoesDaFazenda.length})
              </span>
            )}
          </h3>
          <Button size="sm" onClick={() => setNovoTalhaoAberto(true)}>
            <Plus aria-hidden />
            Novo talhão
          </Button>
        </div>
        <TabelaDados
          dados={talhoesDaFazenda}
          colunas={colunas}
          carregando={talhoes.isPending}
          placeholderBusca="Buscar por talhão ou cultura..."
          aoClicarLinha={(talhao) => navigate(`/talhoes/${talhao.id}`)}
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

          <LocalizacaoDialog
            aberto={localizacaoAberto}
            aoMudarAberto={setLocalizacaoAberto}
            fazenda={fazenda}
            aoSalvar={() => {}}
          />

          <TalhaoFormDialog
            aberto={novoTalhaoAberto}
            aoMudarAberto={setNovoTalhaoAberto}
            fazendaFixaId={fazenda.id}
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
