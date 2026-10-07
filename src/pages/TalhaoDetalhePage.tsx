import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Calculator } from 'lucide-react'
import { listarFazendas, listarTalhoes, excluirTalhao } from '@/api/recursos'
import { ApiError } from '@/api/client'
import { formatarArea } from '@/lib/formatadores'
import { EstadoErro } from '@/components/EstadoErro'
import { buttonVariants } from '@/components/ui/button-variants'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyTitle, EmptyDescription } from '@/components/ui/empty'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { PainelCiclo } from '@/features/talhoes/PainelCiclo'
import { PainelOperacoes } from '@/features/talhoes/PainelOperacoes'
import { PainelAnaliseSolo } from '@/features/talhoes/PainelAnaliseSolo'
import { PainelVisitas } from '@/features/visitas/PainelVisitas'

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
        erro={erro}
        aoTentarDeNovo={() => {
          void talhoes.refetch()
          void fazendas.refetch()
        }}
      />
    )
  }

  if (!carregando && !talhao) {
    return (
      <Empty className="min-h-[45vh]">
        <EmptyContent>
          <EmptyTitle className="mt-0 text-lg">Talhão não encontrado</EmptyTitle>
          <EmptyDescription>
            Ele pode ter sido removido ou o link está incorreto.
          </EmptyDescription>
          <Button onClick={() => navigate('/talhoes')} className="mt-5">
            <ArrowLeft aria-hidden />
            Voltar para talhões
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
            rotulo: fazenda?.name ?? 'Talhões',
            para: fazenda ? `/fazendas/${fazenda.id}` : '/talhoes',
          },
          { rotulo: talhao?.name ?? '' },
        ]}
        nome={talhao?.name ?? ''}
        subtitulo={
          talhao && (
            <>
              <span>{talhao.crop || 'Sem cultura'}</span>
              {fazenda && <span>{fazenda.name}</span>}
            </>
          )
        }
        carregando={carregando}
        aoEditar={() => setEditarAberto(true)}
        acaoPrincipal={
          talhao && (
            <Link
              to={`/talhoes/${talhao.id}/calculadora`}
              className={buttonVariants({ size: 'lg' })}
            >
              <Calculator aria-hidden />
              Abrir calculadora
            </Link>
          )
        }
        aoExcluir={() => setExcluirAberto(true)}
        rotuloExcluir="Excluir talhão"
      />

      {!carregando && (
        <Card>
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
        </Card>
      )}

      {talhao && (
        <>
          <PainelCiclo talhaoId={talhao.id} culturaAtual={talhao.crop} />
          <PainelOperacoes talhaoId={talhao.id} />
          <PainelAnaliseSolo talhaoId={talhao.id} />
          <PainelVisitas talhaoId={talhao.id} />
        </>
      )}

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
