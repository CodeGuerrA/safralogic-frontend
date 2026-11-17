import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FileText, TriangleAlert } from 'lucide-react'
import {
  analiseSoloOptions,
  baixarPdfAnaliseSolo,
  camadasDaAnaliseOptions,
  useAtualizarAposRevisao,
  useLigarAmostraAoTalhao,
  useRevisarCamada,
  type AnaliseSolo,
  type CamadaAnalise,
  type CampoRevisavel,
  type UnidadeDoLaudo,
} from '@/features/talhoes/data/laudo'
import { talhoesOptions } from '@/features/talhoes/data/lista'
import { EstadoErro } from '@/components/EstadoErro'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarDataHora } from '@/lib/formatadores'
import { PreviewPdfDialog } from '@/features/talhoes/PreviewPdfDialog'
import { VisorPdf } from '@/features/talhoes/VisorPdf'
import {
  CabecalhoDoTalhao,
  TalhaoNaoEncontrado,
} from '@/features/talhoes/calculadora/PaginaDoTalhao'
import {
  ehLaudoDeVariasAmostras,
  origemDaLinha,
  tituloDaLinha,
} from '@/features/talhoes/laudo/leituraDoLaudo'
import { AvisoDoLaudo } from '@/features/talhoes/laudo/AvisoDoLaudo'
import { SeletorDeCamadas } from '@/features/talhoes/laudo/SeletorDeCamadas'
import { Dado } from '@/components/ResumoDaFicha'
import { LigacaoDaAmostra } from '@/features/talhoes/laudo/LigacaoDaAmostra'
import {
  ligacaoAGravar,
  ligacaoInicial,
  type LigacaoEscolhida,
} from '@/features/talhoes/laudo/ligacao'
import type { Rascunhos } from '@/features/talhoes/laudo/revisao'
import { RevisaoDaCamada } from '@/features/talhoes/laudo/RevisaoDaCamada'
import { useTalhaoComFazenda } from '@/features/talhoes/useTalhaoComFazenda'

function estadoDaLeitura(analise: AnaliseSolo): string {
  if (analise.reviewedAt) {
    return `Revisado em ${formatarDataHora(analise.reviewedAt)}.`
  }
  return 'Lido pela IA e ainda não revisado.'
}

/**
 * Revisão humana da leitura do laudo (EXT-08): o PDF ao lado dos teores lidos,
 * na unidade que o laudo imprime. Salvar uma camada marca o laudo como
 * revisado; a conversão e a reconferência são do backend.
 */
export function RevisarLaudoPage() {
  const { id, laudoId } = useParams<{ id: string; laudoId: string }>()
  const talhaoId = Number(id)
  const analiseId = Number(laudoId)
  const ligarAmostra = useLigarAmostraAoTalhao(analiseId)
  const revisar = useRevisarCamada(analiseId)
  const atualizarAposRevisao = useAtualizarAposRevisao(analiseId, talhaoId)
  const pagina = useTalhaoComFazenda(talhaoId)

  const analise = useQuery(analiseSoloOptions(analiseId))
  const camadas = useQuery(
    camadasDaAnaliseOptions(
      analiseId,
      analise.data?.extractionStatus === 'EXTRACTED' ||
        analise.data?.extractionStatus === 'REVIEWED',
    ),
  )

  const talhoes = useQuery(talhoesOptions())
  const [camadaAtiva, setCamadaAtiva] = useState(0)
  const [rascunhos, setRascunhos] = useState<Record<number, Rascunhos>>({})
  // O talhão marcado em cada amostra; vai para o servidor junto com a confirmação da leitura.
  const [ligacoes, setLigacoes] = useState<Record<number, LigacaoEscolhida>>({})
  const [pdfAberto, setPdfAberto] = useState(false)

  const erro = pagina.erro ?? analise.error ?? camadas.error
  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para abrir o laudo"
        erro={erro}
        aoTentarDeNovo={() => {
          pagina.tentarDeNovo()
          void analise.refetch()
          void camadas.refetch()
        }}
      />
    )
  }
  if (pagina.naoEncontrado) return <TalhaoNaoEncontrado />

  const laudo = analise.data
  const lista = camadas.data ?? []
  const camada = lista[Math.min(camadaAtiva, lista.length - 1)]
  const doTalhao = `/talhoes/${talhaoId}`
  // EXT-09: laudo com várias amostras liga cada uma ao talhão dela, da mesma fazenda.
  const variasAmostras = ehLaudoDeVariasAmostras(lista)
  const talhoesDaFazenda = (talhoes.data ?? []).filter(
    (t) => t.farmId === pagina.talhao?.farmId,
  )

  // Sem o laudo carregado ainda, o talhão da página: é dele que a revisão foi aberta.
  const talhaoDoEnvio = laudo?.fieldId ?? talhaoId
  const ligacaoDe = (alvo: CamadaAnalise) =>
    ligacoes[alvo.id] ?? ligacaoInicial(alvo, talhaoDoEnvio)

  async function ligarSePreciso(alvo: CamadaAnalise) {
    const gravar = variasAmostras ? ligacaoAGravar(alvo, ligacaoDe(alvo)) : null
    if (!gravar) return
    // Depois de ligar, o laudo passa a aparecer (ou some) na lista do talhão ligado e a cultura
    // dele muda a classe do K no RS e em SC (INT-01): a atualização fica em useLigarAmostraAoTalhao.
    await ligarAmostra.mutateAsync({
      camadaId: alvo.id,
      fieldId: gravar.fieldId,
      depthFromCm: gravar.camada?.de ?? null,
      depthToCm: gravar.camada?.ate ?? null,
    })
    // Gravada, a amostra volta a mostrar o que está no servidor.
    setLigacoes((atuais) =>
      Object.fromEntries(Object.entries(atuais).filter(([id]) => Number(id) !== alvo.id)),
    )
  }
  const buscarPdf = () => baixarPdfAnaliseSolo(laudo!.objectKey)

  async function salvar(
    alvo: CamadaAnalise,
    valores: Partial<Record<CampoRevisavel, string | null>>,
    unidades: Partial<Record<CampoRevisavel, UnidadeDoLaudo>>,
  ) {
    // Um clique só: a ligação da amostra e a leitura conferida são gravadas juntas.
    await ligarSePreciso(alvo)
    await revisar.mutateAsync({ camadaId: alvo.id, valores, unidades })
    setRascunhos((atuais) => ({ ...atuais, [alvo.id]: {} }))
    await atualizarAposRevisao()
  }

  const cabecalho = (
    <CabecalhoDoTalhao
      talhaoId={talhaoId}
      talhao={pagina.talhao}
      fazenda={pagina.fazenda}
      trilha={[{ rotulo: 'Revisar leitura do laudo' }]}
      titulo="Revisar leitura do laudo"
      acao={
        laudo && (
          <Button
            variant="secondary"
            size="sm"
            className="xl:hidden"
            onClick={() => setPdfAberto(true)}
          >
            <FileText aria-hidden />
            Ver o PDF
          </Button>
        )
      }
    />
  )

  if (analise.isPending || (camadas.isPending && camadas.fetchStatus !== 'idle')) {
    return (
      <div className="space-y-6">
        {cabecalho}
        <div className="grid gap-6 xl:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
          <Skeleton className="hidden h-[70vh] rounded-cartao xl:block" />
          <div className="space-y-3">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (!laudo || laudo.fieldId !== talhaoId) {
    return (
      <div className="space-y-6">
        {cabecalho}
        <AvisoDoLaudo
          titulo="Laudo não encontrado neste talhão"
          descricao="Ele pode ter sido excluído ou o link está incorreto."
          voltarPara={doTalhao}
        />
      </div>
    )
  }

  if (!camada) {
    const lendo = laudo.extractionStatus === 'PENDING'
    return (
      <div className="space-y-6">
        {cabecalho}
        <AvisoDoLaudo
          titulo={
            lendo ? 'A IA ainda está lendo este laudo' : 'Não há teores lidos para revisar'
          }
          descricao={
            lendo
              ? 'A leitura leva alguns instantes. Volte daqui a pouco para conferir.'
              : 'A leitura automática não conseguiu extrair os teores deste PDF. Você ainda pode digitá-los na calculadora.'
          }
          voltarPara={doTalhao}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {cabecalho}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] xl:items-start">
        <div className="bg-muted/40 border-border sticky top-4 hidden h-[calc(100dvh-8rem)] rounded-cartao border p-2 xl:block">
          <VisorPdf titulo={laudo.fileName} aoBuscarBlob={buscarPdf} />
        </div>

        <div className="min-w-0">
          <Card>
            <dl className="border-border mb-4 border-b pb-4">
              <Dado rotulo="Arquivo">{laudo.fileName}</Dado>
              {laudo.labName && <Dado rotulo="Laboratório">{laudo.labName}</Dado>}
              <Dado rotulo="Leitura">{estadoDaLeitura(laudo)}</Dado>
            </dl>
            <p className="text-muted-foreground mb-4 text-sm">
              Confira cada teor com o PDF. Os números aparecem como o laudo imprime; ao
              salvar, o sistema converte para cmolc/dm³ e confere de novo com os índices do
              laudo.
            </p>
            <div className="mb-4">
              <SeletorDeCamadas
                lista={lista}
                camada={camada}
                rascunhos={rascunhos}
                aoEscolher={setCamadaAtiva}
              />
            </div>
            {variasAmostras && (
              <div
                role="status"
                className="border-warning/40 bg-warning-subtle text-warning-strong mb-4 flex items-start gap-2 rounded-lg border px-3.5 py-3 text-sm"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p>
                  Este laudo tem {lista.length} amostras. Confira se cada uma é deste
                  talhão.
                </p>
              </div>
            )}
            <div className="mb-4">
              <h2 className="text-base font-semibold">{tituloDaLinha(camada)}</h2>
              {origemDaLinha(camada) && (
                <p className="text-muted-foreground mt-0.5 text-xs">
                  No PDF: {origemDaLinha(camada)}
                </p>
              )}
            </div>
            {variasAmostras && (
              <LigacaoDaAmostra
                key={`ligacao-${camada.id}`}
                camada={camada}
                talhoes={talhoesDaFazenda}
                valor={ligacaoDe(camada)}
                aoMudar={(valor) =>
                  setLigacoes((atuais) => ({ ...atuais, [camada.id]: valor }))
                }
              />
            )}
            <RevisaoDaCamada
              key={camada.id}
              analiseId={analiseId}
              camada={camada}
              rascunhos={rascunhos[camada.id] ?? {}}
              aoMudarRascunhos={(novos) =>
                setRascunhos((atuais) => ({ ...atuais, [camada.id]: novos }))
              }
              aoSalvar={(valores, unidades) => salvar(camada, valores, unidades)}
            />
          </Card>
        </div>
      </div>

      <PreviewPdfDialog
        aberto={pdfAberto}
        aoMudarAberto={setPdfAberto}
        titulo={laudo.fileName}
        aoBuscarBlob={buscarPdf}
      />
    </div>
  )
}
