import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  listarOperacoes,
  excluirFazenda,
} from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { EstadoErro } from '@/components/EstadoErro'
import { Aviso } from '@/components/Aviso'
import { Button } from '@/components/ui/button'
import { Dado, LINK_DO_DADO } from '@/components/ResumoDaFicha'
import { formatarArea } from '@/lib/formatadores'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { AcoesDaFicha } from '@/components/AcoesDaFicha'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'
import { LocalizacaoCard } from '@/features/fazendas/LocalizacaoCard'
import { LocalizacaoDialog } from '@/features/fazendas/LocalizacaoDialog'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { PrevisaoDoTempo } from '@/features/fazendas/PrevisaoDoTempo'
import { TalhoesDaFazenda } from '@/features/fazendas/TalhoesDaFazenda'

/**
 * Perfil da fazenda, pensado para fazendas com muitos talhões: uma caixa com os dados
 * dela, a caixa dos talhões com a lista e a situação de cada um, e a caixa da
 * localização embaixo. O que pede ação (operação
 * atrasada, Remarcar) mora só na ficha do talhão; aqui a situação aponta para ele.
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

  const [fazendas, produtores, talhoes, operacoes] = useQueries({
    queries: [
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
    ],
  })

  // Sem as operações, a lista diria "Nenhuma agendada" sem ser verdade: erro também.
  const erro = fazendas.error ?? produtores.error ?? talhoes.error ?? operacoes.error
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
      toast.success('Fazenda excluída', { description: fazenda.name })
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
  const operacoesDaFazenda = useMemo(() => {
    if (!operacoes.data) return undefined
    const ids = new Set(talhoesDaFazenda.map((t) => t.id))
    return operacoes.data.filter((o) => ids.has(o.fieldId))
  }, [operacoes.data, talhoesDaFazenda])

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar a fazenda"
        erro={erro}
        aoTentarDeNovo={() => {
          void fazendas.refetch()
          void produtores.refetch()
          void talhoes.refetch()
          void operacoes.refetch()
        }}
      />
    )
  }

  if (!carregando && !fazenda) {
    return (
      <Aviso
        icone={SearchX}
        titulo="Fazenda não encontrada"
        texto="Ela pode ter sido excluída, ou o endereço está errado."
        acao={
          <Button variant="secondary" onClick={() => navigate('/fazendas')}>
            <ArrowLeft aria-hidden />
            Voltar para fazendas
          </Button>
        }
      />
    )
  }

  const cadastrarTalhao = () => setNovoTalhaoAberto(true)
  const talhoesCarregados = talhoes.data !== undefined
  const local = fazenda ? [fazenda.city, fazenda.state].filter(Boolean).join(', ') : ''
  const semDado = <span className="text-muted-foreground font-normal">Não informado</span>
  const carregandoDado = (
    <span className="text-muted-foreground font-normal">Carregando</span>
  )

  return (
    <div className="w-full max-w-7xl space-y-6">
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
      />

      {fazenda && (
        <>
          <Superficie>
            <SuperficieTitulo
              titulo="Fazenda"
              acoes={
                <AcoesDaFicha
                  aoEditar={() => setEditarAberto(true)}
                  aoExcluir={() => setExcluirAberto(true)}
                  rotuloExcluir="Excluir fazenda"
                />
              }
            />
            <dl className="divide-border max-w-xl divide-y p-4 sm:p-6">
              {produtor && (
                <Dado rotulo="Produtor">
                  <Link to={`/produtores/${produtor.id}`} className={LINK_DO_DADO}>
                    {produtor.name}
                  </Link>
                </Dado>
              )}
              <Dado rotulo="Local">{local || semDado}</Dado>
              <Dado rotulo="Área total">
                {talhoesCarregados
                  ? formatarArea(talhoesDaFazenda.reduce((soma, t) => soma + t.area, 0))
                  : carregandoDado}
              </Dado>
              <Dado rotulo="Talhões">
                {talhoesCarregados ? talhoesDaFazenda.length : carregandoDado}
              </Dado>
            </dl>
          </Superficie>

          <Superficie>
            <SuperficieTitulo
              titulo="Talhões"
              contagem={talhoesCarregados ? talhoesDaFazenda.length : undefined}
            />
            <div className="p-4 sm:p-6">
              <TalhoesDaFazenda
                talhoes={talhoesDaFazenda}
                operacoes={operacoesDaFazenda}
                carregando={talhoes.isPending}
                aoCadastrar={cadastrarTalhao}
              />
            </div>
          </Superficie>

          <PrevisaoDoTempo fazendaId={fazenda.id} />

          <Superficie>
            <SuperficieTitulo titulo="Localização" />
            <div className="p-4 sm:p-6">
              <LocalizacaoCard
                fazenda={fazenda}
                semTitulo
                aoEditar={() => setLocalizacaoAberto(true)}
              />
            </div>
          </Superficie>
        </>
      )}

      {fazenda && (
        <>
          <FazendaFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            fazenda={fazenda}
            aoSalvar={(f) => toast.success('Fazenda salva', { description: f.name })}
          />

          <LocalizacaoDialog
            aberto={localizacaoAberto}
            aoMudarAberto={setLocalizacaoAberto}
            fazenda={fazenda}
            aoSalvar={() =>
              toast.success('Localização salva', { description: fazenda.name })
            }
          />

          <TalhaoFormDialog
            aberto={novoTalhaoAberto}
            aoMudarAberto={setNovoTalhaoAberto}
            fazendaFixaId={fazenda.id}
            aoSalvar={(t) => toast.success('Talhão salvo', { description: t.name })}
          />

          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir fazenda"
            descricao={
              <>
                Excluir <strong>{fazenda.name}</strong> apaga também os talhões e tudo o
                que foi registrado neles. Não dá para desfazer.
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
