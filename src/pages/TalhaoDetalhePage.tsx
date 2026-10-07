import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Calculator, SearchX } from 'lucide-react'
import { listarFazendas, listarTalhoes, excluirTalhao } from '@/api/recursos'
import { ApiError } from '@/api/client'
import { toast } from 'sonner'
import { EstadoErro } from '@/components/EstadoErro'
import { buttonVariants } from '@/components/ui/button-variants'
import { Button } from '@/components/ui/button'
import { Aviso } from '@/components/Aviso'
import { DadosFicha } from '@/components/DadosFicha'
import { Secao } from '@/components/Secao'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { PainelCiclo } from '@/features/talhoes/PainelCiclo'
import { PainelOperacoes } from '@/features/talhoes/PainelOperacoes'
import { PainelAnaliseSolo } from '@/features/talhoes/PainelAnaliseSolo'
import { PainelVisitas } from '@/features/visitas/PainelVisitas'
import { ResumoTalhao } from '@/features/talhoes/ResumoTalhao'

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
      toast.success('Talhão excluído', { description: talhao.name })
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
      <Aviso
        icone={SearchX}
        titulo="Talhão não encontrado"
        texto="Ele pode ter sido excluído, ou o endereço está errado."
        acao={
          <Button variant="secondary" onClick={() => navigate('/talhoes')}>
            <ArrowLeft aria-hidden />
            Voltar para talhões
          </Button>
        }
      />
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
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
          [talhao.crop || 'Sem cultura', fazenda && `na ${fazenda.name}`]
            .filter(Boolean)
            .join(', ')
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

      {talhao && (
        <>
          <ResumoTalhao talhao={talhao} />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-8">
              <PainelOperacoes talhaoId={talhao.id} />
              <PainelVisitas talhaoId={talhao.id} />
              <PainelAnaliseSolo talhaoId={talhao.id} />
            </div>
            <div className="min-w-0 space-y-8">
              <PainelCiclo talhaoId={talhao.id} culturaAtual={talhao.crop} />
              <Secao titulo="Dados do talhão">
                <DadosFicha
                  itens={[
                    { rotulo: 'Fazenda', valor: fazenda?.name ?? 'Não encontrada' },
                    {
                      rotulo: 'Cultura atual',
                      valor: talhao.crop || (
                        <span className="text-muted-foreground">Sem cultura</span>
                      ),
                    },
                    { rotulo: 'Solo', valor: talhao.soilType },
                  ]}
                />
              </Secao>
            </div>
          </div>
        </>
      )}

      {talhao && (
        <>
          <TalhaoFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            talhao={talhao}
            aoSalvar={(t) => toast.success('Talhão salvo', { description: t.name })}
          />

          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir talhão"
            descricao={
              <>
                Excluir <strong>{talhao.name}</strong> apaga também as visitas, as
                operações e os laudos dele. Não dá para desfazer.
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
