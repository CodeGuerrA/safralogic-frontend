import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Calculator, SearchX } from 'lucide-react'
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
import { EsqueletoDoTalhao } from '@/features/talhoes/EsqueletoDoTalhao'
import { ABAS_DO_TALHAO, type AbaDoTalhao } from '@/features/talhoes/rotulosDaFicha'
import {
  mensagemDoErro,
  useAbasDoTalhao,
  useExcluirTalhao,
  useRestaurarTalhao,
  useTalhoesEFazendas,
  useVisitasDaSafra,
} from '@/features/talhoes/data/fichaDoTalhao'
import { JanelaDePlantio } from '@/features/zarc/JanelaDePlantio'

function abaDoEndereco(valor: string | null): AbaDoTalhao {
  return ABAS_DO_TALHAO.find((aba) => aba.valor === valor)?.valor ?? 'operacoes'
}

/**
 * Contagem ao lado do nome da aba; fica em branco enquanto carrega, em vez de mostrar 0.
 * Guarda a largura de dois dígitos desde o início, para a chegada do número não empurrar
 * as abas ao lado (CLS).
 */
function Contagem({ valor }: { readonly valor: number | undefined }) {
  return (
    <span className="text-muted-foreground inline-block min-w-[2ch] text-left font-normal tabular-nums">
      {valor}
    </span>
  )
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
  // Uma chamada só, em forma de função: os outros parâmetros do endereço (?aba=, filtros) ficam como estão.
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

  const { talhoes, fazendas } = useTalhoesEFazendas()

  // As mesmas chaves dos painéis: as contagens das abas não fazem requisição a mais.
  const { operacoes, visitas, laudos, ciclos } = useAbasDoTalhao(talhaoId)
  const safra = escolherSafra(ciclos.data, parametros.get('safra'))
  const lendoSafraEncerrada = safraEncerrada(safra)

  // Safra encerrada: as visitas dela vêm da lista própria (a do talhão traz só a em andamento).
  // A mesma chave da aba, então não faz requisição a mais.
  const visitasDaEncerrada = useVisitasDaSafra(safra?.id, lendoSafraEncerrada)

  // As contagens das abas dizem a mesma coisa que as listas: o que é da safra escolhida.
  const contagens: Record<Exclude<AbaDoTalhao, 'vigor'>, number | undefined> = {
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
  // O topo da ficha (talhão, operações e safras) entra de uma vez: o número de linhas em
  // "Precisa de atenção" e a linha da safra dependem dos três, e cada um chegando sozinho
  // empurrava a caixa das abas para baixo e para cima (CLS 0,17 a 0,26 medido a 1440 px).
  const carregando = talhoes.isPending
  const carregandoTopo = carregando || operacoes.isPending || ciclos.isPending

  const talhao = talhoes.data?.find((t) => t.id === talhaoId)
  const fazenda = fazendas.data?.find((f) => f.id === talhao?.farmId)

  // A largura que o esqueleto mediu na linha da safra, para a linha pronta nascer na medida.
  const [larguraDaLinha, setLarguraDaLinha] = useState<number>()

  const [editarAberto, setEditarAberto] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const excluirTalhao = useExcluirTalhao()
  const desfazer = useRestaurarTalhao()
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!talhao) return
    setErroExclusao(null)
    try {
      await excluirTalhao.mutateAsync(talhao.id)
      const { id, name } = talhao
      avisarExclusaoComDesfazer({
        titulo: 'Talhão excluído',
        descricao: name,
        restaurar: () => desfazer.restaurar(id),
        aoRestaurar: desfazer.aoRestaurar,
        tituloRestaurado: 'Talhão restaurado',
        descricaoRestaurado: DESCRICAO_TALHAO_RESTAURADO,
      })
      navigate(talhao.farmId ? `/fazendas/${talhao.farmId}` : '/talhoes')
    } catch (error) {
      setErroExclusao(mensagemDoErro(error, 'Não foi possível excluir o talhão.'))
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

      {carregandoTopo && <EsqueletoDoTalhao aba={aba} aoMedirLinha={setLarguraDaLinha} />}

      {talhao && !carregandoTopo && (
        <>
          <TopoDoTalhao
            talhao={talhao}
            fazenda={fazenda}
            larguraDaLinha={larguraDaLinha}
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

          <JanelaDePlantio
            talhaoId={talhao.id}
            fazendaId={fazenda?.id}
            aoDefinirCultura={() => setEditarAberto(true)}
            safraAtivaId={ciclos.data?.find((c) => c.status === 'ACTIVE')?.id}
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
                {ABAS_DO_TALHAO.map(({ valor, nome }) => (
                  <TabsTrigger key={valor} value={valor}>
                    {nome}
                    {valor !== 'vigor' && <Contagem valor={contagens[valor]} />}
                  </TabsTrigger>
                ))}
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
            excluindo={excluirTalhao.isPending}
            erro={erroExclusao}
          />
        </>
      )}
    </div>
  )
}
