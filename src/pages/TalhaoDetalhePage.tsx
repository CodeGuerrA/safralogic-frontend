import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Construction, Pencil, Sprout, Trash2 } from 'lucide-react'
import { listarFazendas, listarTalhoes, excluirTalhao } from '@/api/recursos'
import { ApiError } from '@/api/client'
import { formatarArea } from '@/lib/formatadores'
import { EstadoErro } from '@/components/EstadoErro'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { PainelCiclo } from '@/features/talhoes/PainelCiclo'
import { PainelOperacoes } from '@/features/talhoes/PainelOperacoes'
import { PainelAnaliseSolo } from '@/features/talhoes/PainelAnaliseSolo'

/**
 * Perfil do talhão. Mesmo padrão de join no cliente de ProdutorDetalhePage e
 * FazendaDetalhePage.
 *
 * Base do talhão + ciclo de safra + operações + análise de solo. Visitas
 * técnicas fica para uma fase seguinte (decisão do Rubatto em 17/08/2026 —
 * é a maior sub-área sozinha, com upload de foto e assistente de IA).
 */
export function TalhaoDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const talhaoId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [talhoes, fazendas] = useQueries({
    queries: [
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
    ],
  })

  const erro = talhoes.error ?? fazendas.error
  const carregando = talhoes.isPending

  const talhao = talhoes.data?.find((t) => t.id === talhaoId)
  const fazenda = fazendas.data?.find((f) => f.id === talhao?.farmId)

  const [editarAberto, setEditarAberto] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!talhao) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirTalhao(talhao.id)
      await queryClient.invalidateQueries({ queryKey: ['talhoes'] })
      navigate(talhao.farmId ? `/fazendas/${talhao.farmId}` : '/talhoes')
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir o talhão.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o talhão"
        mensagem={erro.message}
        aoTentarDeNovo={() => {
          void talhoes.refetch()
          void fazendas.refetch()
        }}
      />
    )
  }

  if (!carregando && !talhao) {
    return (
      <div className="border-border bg-card grid min-h-[45vh] place-items-center rounded-xl border border-dashed">
        <div className="max-w-sm px-6 text-center">
          <h2 className="text-lg font-semibold">Talhão não encontrado</h2>
          <p className="text-muted-foreground mt-1.5 text-sm">
            Ele pode ter sido removido ou o link está incorreto.
          </p>
          <Button onClick={() => navigate('/talhoes')} className="mt-5">
            <ArrowLeft aria-hidden />
            Voltar para talhões
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <CabecalhoDetalhe
        itensBreadcrumb={[
          {
            rotulo: fazenda?.name ?? 'Talhões',
            para: fazenda ? `/fazendas/${fazenda.id}` : '/talhoes',
          },
          { rotulo: talhao?.name ?? '' },
        ]}
        nome={talhao?.name ?? ''}
        subtitulo={
          talhao &&
          (talhao.crop ? (
            <span className="bg-success-subtle text-success-strong inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
              <Sprout className="size-3.5" aria-hidden />
              {talhao.crop}
            </span>
          ) : (
            <span className="text-xs">Sem cultura</span>
          ))
        }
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
        <div className="border-border bg-card rounded-xl border p-5 shadow-sm sm:p-6">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground text-xs">Área</dt>
              <dd className="tabular-nums">{formatarArea(talhao!.area)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Tipo de solo</dt>
              <dd>{talhao!.soilType}</dd>
            </div>
          </dl>
        </div>
      )}

      {talhao && (
        <>
          <PainelCiclo talhaoId={talhao.id} culturaAtual={talhao.crop} />
          <PainelOperacoes talhaoId={talhao.id} />
          <PainelAnaliseSolo talhaoId={talhao.id} />
        </>
      )}

      <div className="border-border bg-card rounded-xl border border-dashed p-6 text-center">
        <span className="bg-muted text-muted-foreground mx-auto grid size-12 place-items-center rounded-xl">
          <Construction className="size-6" aria-hidden />
        </span>
        <h3 className="mt-4 text-sm font-semibold">
          Visitas técnicas ainda não migradas
        </h3>
        <p className="text-muted-foreground mt-1.5 text-sm">
          Continuam funcionando na versão em Bootstrap. Entram aqui em fases seguintes da
          migração.
        </p>
      </div>

      {talhao && (
        <>
          <TalhaoFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            talhao={talhao}
            aoSalvar={() => {}}
          />

          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir talhão"
            descricao={
              <>
                Deseja realmente excluir <strong>{talhao.name}</strong>? Esta ação não
                pode ser desfeita.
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
