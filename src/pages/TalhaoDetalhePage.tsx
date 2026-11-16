import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Calculator, SearchX } from 'lucide-react'
import {
  listarFazendas,
  listarTalhoes,
  excluirTalhao,
  restaurarTalhao,
  listarOperacoes,
  listarVisitasDoTalhao,
  listarAnalisesSolo,
  listarCiclosDoTalhao,
  listarVisitasDaSafra,
} from '@/api/recursos'
import { ApiError } from '@/api/client'
import { toast } from 'sonner'
import {
  avisarExclusaoComDesfazer,
  DESCRICAO_TALHAO_RESTAURADO,
} from '@/lib/desfazerExclusao'
import { EstadoErro } from '@/components/EstadoErro'
import { buttonVariants } from '@/components/ui/button-variants'
import { Button } from '@/components/ui/button'
import { Aviso } from '@/components/Aviso'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Superficie } from '@/components/ui/superficie'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { AcoesDaFicha } from '@/components/AcoesDaFicha'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'
import { PainelCiclo } from '@/features/talhoes/PainelCiclo'
import { PainelVigor } from '@/features/talhoes/PainelVigor'
import { PainelOperacoes } from '@/features/talhoes/PainelOperacoes'
import { PainelAnaliseSolo } from '@/features/talhoes/PainelAnaliseSolo'
import { PainelVisitas } from '@/features/visitas/PainelVisitas'
import { SeletorDeSafra } from '@/features/talhoes/SeletorDeSafra'
import {
  OperacoesDaSafraEncerrada,
  VisitasDaSafraEncerrada,
} from '@/features/talhoes/SafraEncerrada'
import { OperacoesSemSafra } from '@/features/talhoes/OperacoesSemSafra'
import {
  escolherSafra,
  laudosDaSafra,
  operacoesDaSafra,
  safraAnterior,
  safraEncerrada,
} from '@/features/talhoes/safras'
import { TopoDoTalhao } from '@/features/talhoes/TopoDoTalhao'

const ABAS = ['operacoes', 'visitas', 'laudos', 'safras', 'vigor'] as const
type Aba = (typeof ABAS)[number]

function abaDoEndereco(valor: string | null): Aba {
  return ABAS.find((aba) => aba === valor) ?? 'operacoes'
}

/** Contagem ao lado do nome da aba; some enquanto carrega, em vez de mostrar 0. */
function Contagem({ valor }: { readonly valor: number | undefined }) {
  if (valor === undefined) return null
  return <span className="text-muted-foreground font-normal tabular-nums">{valor}</span>
}

/**
 * Perfil do talhão, em abas: cada assunto (operações, visitas, laudos, safras)
 * na sua aba, com a sua única ação. Fazenda, cultura, solo e área já estão na
 * trilha, no subtítulo e no resumo, por isso não têm aba própria. A aba aberta
 * fica no endereço (?aba=visitas), para o link e o voltar do navegador abrirem
 * no mesmo lugar. Mesmo padrão de join no cliente de ProdutorDetalhePage e
 * FazendaDetalhePage.
 */
export function TalhaoDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const talhaoId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [parametros, setParametros] = useSearchParams()
  const aba = abaDoEndereco(parametros.get('aba'))

  // replace: trocar de aba não empilha histórico; os outros parâmetros do endereço ficam.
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

  // A safra também fica no endereço (?safra=12), como a aba; vale o que existe neste talhão.
  // Uma chamada só, em forma de função: os outros parâmetros (?aba=, filtros) ficam como estão.
  function trocarSafra(idDaSafra: number) {
    setParametros(
      (atuais) => {
        const novos = new URLSearchParams(atuais)
        novos.set('safra', String(idDaSafra))
        return novos
      },
      { replace: true, preventScrollReset: true },
    )
  }

  const [talhoes, fazendas] = useQueries({
    queries: [
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
    ],
  })

  // As mesmas chaves dos painéis: as contagens das abas não fazem requisição a mais.
  const [operacoes, visitas, laudos, ciclos] = useQueries({
    queries: [
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
      { queryKey: ['visitas', talhaoId], queryFn: () => listarVisitasDoTalhao(talhaoId) },
      {
        queryKey: ['analises-solo', talhaoId],
        queryFn: () => listarAnalisesSolo(talhaoId),
      },
      { queryKey: ['ciclos', talhaoId], queryFn: () => listarCiclosDoTalhao(talhaoId) },
    ],
  })
  const safra = escolherSafra(ciclos.data, parametros.get('safra'))
  const lendoSafraEncerrada = safraEncerrada(safra)

  // Safra encerrada: as visitas dela vêm da lista própria (a do talhão traz só a em andamento).
  // A mesma chave da aba, então não faz requisição a mais.
  const visitasDaEncerrada = useQuery({
    queryKey: ['visitas-da-safra', safra?.id],
    queryFn: () => listarVisitasDaSafra(safra!.id),
    enabled: lendoSafraEncerrada,
  })

  // As contagens das abas dizem a mesma coisa que as listas: o que é da safra escolhida.
  const contagens: Record<Exclude<Aba, 'vigor'>, number | undefined> = {
    operacoes: operacoes.data
      ? operacoesDaSafra(operacoes.data, talhaoId, safra).length
      : undefined,
    visitas: lendoSafraEncerrada ? visitasDaEncerrada.data?.length : visitas.data?.length,
    laudos: laudos.data ? laudosDaSafra(laudos.data, safra).length : undefined,
    safras: ciclos.data?.length,
  }

  // Talhão com safra em andamento não se exclui: o servidor também recusa (409).
  const safraEmAndamento = ciclos.data?.some((c) => c.status === 'ACTIVE') ?? false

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
      const { id, name } = talhao
      avisarExclusaoComDesfazer({
        titulo: 'Talhão excluído',
        descricao: name,
        restaurar: () => restaurarTalhao(id),
        aoRestaurar: () => queryClient.invalidateQueries({ queryKey: ['talhoes'] }),
        tituloRestaurado: 'Talhão restaurado',
        descricaoRestaurado: DESCRICAO_TALHAO_RESTAURADO,
      })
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
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoDetalhe
        itensBreadcrumb={[
          {
            rotulo: fazenda?.name ?? 'Talhões',
            para: fazenda ? `/fazendas/${fazenda.id}` : '/talhoes',
          },
          { rotulo: talhao?.name ?? '' },
        ]}
        nome={talhao?.name ?? ''}
        carregando={carregando}
      />

      {talhao && (
        <>
          <TopoDoTalhao
            talhao={talhao}
            fazenda={fazenda}
            aoVerOperacoes={() => trocarAba('operacoes')}
            acoes={
              <AcoesDaFicha
                aoEditar={() => setEditarAberto(true)}
                aoExcluir={() => setExcluirAberto(true)}
                rotuloExcluir="Excluir talhão"
                motivoSemExcluir={
                  safraEmAndamento ? 'Encerre a safra para excluir' : undefined
                }
              />
            }
          />

          <Tabs asChild value={aba} onValueChange={trocarAba}>
            <Superficie>
              {ciclos.data && safra && (
                <SeletorDeSafra
                  ciclos={ciclos.data}
                  selecionada={safra}
                  aoEscolher={trocarSafra}
                />
              )}
              <TabsList aria-label="Assuntos do talhão">
                <TabsTrigger value="operacoes">
                  Operações <Contagem valor={contagens.operacoes} />
                </TabsTrigger>
                <TabsTrigger value="visitas">
                  Visitas <Contagem valor={contagens.visitas} />
                </TabsTrigger>
                <TabsTrigger value="laudos">
                  Laudos e cálculo <Contagem valor={contagens.laudos} />
                </TabsTrigger>
                <TabsTrigger value="safras">
                  Safras <Contagem valor={contagens.safras} />
                </TabsTrigger>
                <TabsTrigger value="vigor">Vigor</TabsTrigger>
              </TabsList>

              <TabsContent value="operacoes">
                {lendoSafraEncerrada ? (
                  <OperacoesDaSafraEncerrada
                    safra={safra}
                    talhao={talhao}
                    fazenda={fazenda}
                  />
                ) : (
                  <PainelOperacoes talhaoId={talhao.id} emAba safra={safra} />
                )}
                {safra && (
                  <OperacoesSemSafra
                    talhaoId={talhao.id}
                    talhao={talhao}
                    fazenda={fazenda}
                  />
                )}
              </TabsContent>
              <TabsContent value="visitas">
                {lendoSafraEncerrada ? (
                  <VisitasDaSafraEncerrada safra={safra} />
                ) : (
                  <PainelVisitas
                    talhaoId={talhao.id}
                    emAba
                    aoIrParaSafras={() => trocarAba('safras')}
                  />
                )}
              </TabsContent>
              <TabsContent value="laudos">
                <PainelAnaliseSolo
                  key={safra?.id}
                  talhaoId={talhao.id}
                  emAba
                  safra={safra}
                  somenteLeitura={lendoSafraEncerrada}
                  acaoPrincipal={
                    lendoSafraEncerrada ? undefined : (
                    <Link
                      to={`/talhoes/${talhao.id}/calculadora`}
                      className={buttonVariants()}
                    >
                      <Calculator aria-hidden />
                      Abrir calculadora
                    </Link>
                    )
                  }
                />
              </TabsContent>
              <TabsContent value="safras">
                <PainelCiclo
                  talhaoId={talhao.id}
                  culturaAtual={talhao.crop}
                  safraSelecionada={safra}
                  emAba
                  aoDefinirCultura={() => setEditarAberto(true)}
                />
              </TabsContent>
              <TabsContent value="vigor">
                <PainelVigor
                  talhao={talhao}
                  fazenda={fazenda}
                  safra={safra}
                  safraAnterior={safraAnterior(ciclos.data, safra)}
                />
              </TabsContent>
            </Superficie>
          </Tabs>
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
                Excluir <strong>{talhao.name}</strong> tira o talhão e as operações dele
                das listas. As visitas e os laudos ficam guardados. Não dá para desfazer.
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
