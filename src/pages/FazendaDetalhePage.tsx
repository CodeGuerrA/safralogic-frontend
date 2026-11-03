import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Superficie } from '@/components/ui/superficie'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'
import { LocalizacaoCard } from '@/features/fazendas/LocalizacaoCard'
import { LocalizacaoDialog } from '@/features/fazendas/LocalizacaoDialog'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { ResumoFazenda } from '@/features/fazendas/ResumoFazenda'
import { TalhoesDaFazenda } from '@/features/fazendas/TalhoesDaFazenda'

const ABAS = ['talhoes', 'localizacao'] as const
type Aba = (typeof ABAS)[number]

function abaDoEndereco(valor: string | null): Aba {
  return ABAS.find((aba) => aba === valor) ?? 'talhoes'
}

/**
 * Perfil da fazenda, pensado para fazendas com muitos talhões: o resumo diz o
 * que pede atenção, e a superfície traz a aba Talhões (lista com busca, 20 por
 * página, atrasados no topo) e a aba Localização. Produtor, cidade, talhões e
 * área já estão na trilha, no subtítulo e no resumo, por isso não há seção de
 * dados. A aba aberta fica no endereço (?aba=localizacao).
 *
 * Mesmo padrão de ProdutorDetalhePage: join no cliente sobre as listagens já
 * cacheadas (mesma queryKey), sem endpoint novo e sem refetch ao vir de
 * dentro do app.
 */
/** "De João Batista Moreira, em Rio Verde, GO": de quem é e onde fica, numa frase. */
function linhaDeApoio(produtor: string | undefined, cidade: string) {
  const partes = [produtor && `de ${produtor}`, cidade && `em ${cidade}`].filter(Boolean)
  const frase = partes.join(', ')
  return frase.charAt(0).toUpperCase() + frase.slice(1)
}

export function FazendaDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const fazendaId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [parametros, setParametros] = useSearchParams()
  const aba = abaDoEndereco(parametros.get('aba'))

  // replace: trocar de aba não empilha histórico; os outros parâmetros ficam.
  function trocarAba(valor: string) {
    setParametros(
      (atuais) => {
        const novos = new URLSearchParams(atuais)
        novos.set('aba', valor)
        return novos
      },
      { replace: true, preventScrollReset: true },
    )
  }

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
  const cidade = [fazenda?.city, fazenda?.state].filter(Boolean).join(', ')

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
        subtitulo={linhaDeApoio(produtor?.name, cidade)}
        carregando={carregando}
        aoEditar={() => setEditarAberto(true)}
        rotuloEditarNoMenu="Editar fazenda"
        aoExcluir={() => setExcluirAberto(true)}
        rotuloExcluir="Excluir fazenda"
      />

      {fazenda && (
        <>
          <ResumoFazenda talhoes={talhoesDaFazenda} operacoes={operacoesDaFazenda} />

          <Tabs asChild value={aba} onValueChange={trocarAba}>
            <Superficie>
              <TabsList aria-label="Assuntos da fazenda">
                <TabsTrigger value="talhoes">
                  Talhões{' '}
                  {talhoes.data && (
                    <span className="text-muted-foreground font-normal tabular-nums">
                      {talhoesDaFazenda.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="localizacao">Localização</TabsTrigger>
              </TabsList>

              <TabsContent value="talhoes">
                <h2 className="sr-only">Talhões</h2>
                <TalhoesDaFazenda
                  talhoes={talhoesDaFazenda}
                  operacoes={operacoesDaFazenda}
                  carregando={talhoes.isPending}
                  aoCadastrar={cadastrarTalhao}
                />
              </TabsContent>
              <TabsContent value="localizacao">
                <LocalizacaoCard
                  fazenda={fazenda}
                  emAba
                  aoEditar={() => setLocalizacaoAberto(true)}
                />
              </TabsContent>
            </Superficie>
          </Tabs>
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
