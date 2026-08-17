import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { ArrowLeft, Mail, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { listarFazendas, listarProdutores, excluirProdutor } from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { formatarDocumento, formatarTelefone } from '@/lib/formatadores'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { ProdutorFormDialog } from '@/features/produtores/ProdutorFormDialog'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'

/**
 * Perfil do produtor + fazendas dele.
 *
 * Segue o mesmo join no cliente das listagens (ProdutoresPage, FazendasPage):
 * os dois recursos já são buscados por elas com a mesma queryKey, então
 * chegar aqui a partir da listagem não refaz a requisição — só filtra o
 * produtor e as fazendas pelo id da rota.
 */
export function ProdutorDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const produtorId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [produtores, fazendas] = useQueries({
    queries: [
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
    ],
  })

  const erro = produtores.error ?? fazendas.error
  const carregando = produtores.isPending

  const produtor = produtores.data?.find((p) => p.id === produtorId)

  const [editarAberto, setEditarAberto] = useState(false)
  const [novaFazendaAberta, setNovaFazendaAberta] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!produtor) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirProdutor(produtor.id)
      await queryClient.invalidateQueries({ queryKey: ['produtores'] })
      navigate('/produtores')
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir o produtor.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  const fazendasDoProdutor = useMemo<Fazenda[]>(
    () => (fazendas.data ?? []).filter((f) => f.producerId === produtorId),
    [fazendas.data, produtorId],
  )

  const colunas = useMemo<ColumnDef<Fazenda, unknown>[]>(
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
    ],
    [],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o produtor"
        mensagem={erro.message}
        aoTentarDeNovo={() => {
          void produtores.refetch()
          void fazendas.refetch()
        }}
      />
    )
  }

  if (!carregando && !produtor) {
    return (
      <div className="border-border bg-card grid min-h-[45vh] place-items-center rounded-xl border border-dashed">
        <div className="max-w-sm px-6 text-center">
          <h2 className="text-lg font-semibold">Produtor não encontrado</h2>
          <p className="text-muted-foreground mt-1.5 text-sm">
            Ele pode ter sido removido ou o link está incorreto.
          </p>
          <Button onClick={() => navigate('/produtores')} className="mt-5">
            <ArrowLeft aria-hidden />
            Voltar para produtores
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <Link
        to="/produtores"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Produtores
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
                <Avatar nome={produtor!.name} className="size-14 text-base" />
                <div>
                  <h2 className="text-lg font-semibold">{produtor!.name}</h2>
                  <p className="text-muted-foreground text-sm tabular-nums">
                    {formatarDocumento(produtor!.document)}
                  </p>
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
                <dt className="text-muted-foreground text-xs">WhatsApp</dt>
                <dd className="tabular-nums">{formatarTelefone(produtor!.whatsapp)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">E-mail</dt>
                <dd>
                  {produtor!.email ? (
                    <a
                      href={`mailto:${produtor!.email}`}
                      className="text-primary hover:text-primary-hover inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Mail className="size-3.5" aria-hidden />
                      {produtor!.email}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </>
        )}
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">
            Fazendas
            {!carregando && (
              <span className="text-muted-foreground ml-1.5 font-normal">
                ({fazendasDoProdutor.length})
              </span>
            )}
          </h3>
          <Button size="sm" onClick={() => setNovaFazendaAberta(true)}>
            <Plus aria-hidden />
            Nova fazenda
          </Button>
        </div>
        <TabelaDados
          dados={fazendasDoProdutor}
          colunas={colunas}
          carregando={fazendas.isPending}
          placeholderBusca="Buscar por fazenda ou cidade..."
          aoClicarLinha={(fazenda) => navigate(`/fazendas/${fazenda.id}`)}
          vazio={{
            titulo: 'Nenhuma fazenda cadastrada',
            descricao: 'Cadastre a primeira fazenda deste produtor.',
          }}
        />
      </div>

      {produtor && (
        <>
          <ProdutorFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            produtor={produtor}
            aoSalvar={() => {}}
          />

          <FazendaFormDialog
            aberto={novaFazendaAberta}
            aoMudarAberto={setNovaFazendaAberta}
            produtorFixoId={produtor.id}
            aoSalvar={() => {}}
          />

          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir produtor"
            descricao={
              <>
                Deseja realmente excluir <strong>{produtor.name}</strong>? Esta ação
                excluirá todas as fazendas e dados associados a ele e não pode ser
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
