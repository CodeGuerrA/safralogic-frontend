import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, CircleDashed, FileText, TriangleAlert } from 'lucide-react'
import {
  baixarPdfAnaliseSolo,
  buscarAnaliseSolo,
  ligarAmostraAoTalhao,
  listarCamadasAnalise,
  listarTalhoes,
  revisarCamada,
} from '@/api/recursos'
import type {
  AnaliseSolo,
  CamadaAnalise,
  CampoRevisavel,
  UnidadeDoLaudo,
} from '@/api/tipos'
import { EstadoErro } from '@/components/EstadoErro'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarDataHora } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { PreviewPdfDialog } from '@/features/talhoes/PreviewPdfDialog'
import { VisorPdf } from '@/features/talhoes/VisorPdf'
import {
  CabecalhoDoTalhao,
  TalhaoNaoEncontrado,
} from '@/features/talhoes/calculadora/PaginaDoTalhao'
import {
  ehLaudoDeVariasAmostras,
  rotuloDoSeletor,
  rotuloLinha,
  origemDaLinha,
  tituloDaLinha,
} from '@/features/talhoes/laudo/leituraDoLaudo'
import { LigacaoDaAmostra } from '@/features/talhoes/laudo/LigacaoDaAmostra'
import {
  camposDaCamada,
  mudou,
  rascunhoInicial,
  situacaoDaCamada,
  type Rascunhos,
} from '@/features/talhoes/laudo/revisao'
import { RevisaoDaCamada } from '@/features/talhoes/laudo/RevisaoDaCamada'
import { useTalhaoComFazenda } from '@/features/talhoes/useTalhaoComFazenda'

const SITUACAO = {
  atencao: { rotulo: 'Atenção', icone: TriangleAlert, classe: 'text-warning-strong' },
  confere: { rotulo: 'Confere', icone: CheckCircle2, classe: 'text-success-strong' },
  'sem-conferencia': {
    rotulo: 'Sem conferência',
    icone: CircleDashed,
    classe: 'text-muted-foreground',
  },
} as const

function estadoDaLeitura(analise: AnaliseSolo): string {
  if (analise.reviewedAt) {
    return `Revisado em ${formatarDataHora(analise.reviewedAt)}.`
  }
  return 'Lido pela IA e ainda não revisado.'
}

function temAlteracao(camada: CamadaAnalise, rascunhos: Rascunhos | undefined): boolean {
  if (!rascunhos) return false
  return camposDaCamada(camada).some((campo) =>
    mudou(campo, rascunhos[campo.campo] ?? rascunhoInicial(campo)),
  )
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
  const queryClient = useQueryClient()
  const pagina = useTalhaoComFazenda(talhaoId)

  const analise = useQuery({
    queryKey: ['analise-solo', analiseId],
    queryFn: () => buscarAnaliseSolo(analiseId),
  })
  const camadas = useQuery({
    queryKey: ['analise-solo-camadas', analiseId],
    queryFn: () => listarCamadasAnalise(analiseId),
    enabled:
      analise.data?.extractionStatus === 'EXTRACTED' ||
      analise.data?.extractionStatus === 'REVIEWED',
  })

  const talhoes = useQuery({ queryKey: ['talhoes'], queryFn: listarTalhoes })
  const [camadaAtiva, setCamadaAtiva] = useState(0)
  const [rascunhos, setRascunhos] = useState<Record<number, Rascunhos>>({})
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

  async function ligar(
    alvo: CamadaAnalise,
    fieldId: number | null,
    profundidade: { de: number; ate: number } | null,
  ) {
    await ligarAmostraAoTalhao(analiseId, alvo.id, {
      fieldId,
      depthFromCm: profundidade?.de ?? null,
      depthToCm: profundidade?.ate ?? null,
    })
    await queryClient.invalidateQueries({ queryKey: ['analise-solo-camadas', analiseId] })
    // O laudo passa a aparecer (ou some) na lista do talhão ligado.
    await queryClient.invalidateQueries({ queryKey: ['analises-solo'] })
    // A cultura do talhão ligado muda a classe do K no RS e em SC (INT-01).
    await queryClient.invalidateQueries({ queryKey: ['interpretacao-camada', analiseId] })
  }
  const buscarPdf = () => baixarPdfAnaliseSolo(laudo!.objectKey)

  async function salvar(
    alvo: CamadaAnalise,
    valores: Partial<Record<CampoRevisavel, string | null>>,
    unidades: Partial<Record<CampoRevisavel, UnidadeDoLaudo>>,
  ) {
    const revisada = await revisarCamada(analiseId, alvo.id, valores, unidades)
    queryClient.setQueryData<CamadaAnalise[]>(
      ['analise-solo-camadas', analiseId],
      (atuais) => atuais?.map((c) => (c.id === revisada.id ? revisada : c)),
    )
    setRascunhos((atuais) => ({ ...atuais, [alvo.id]: {} }))
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['analise-solo', analiseId] }),
      queryClient.invalidateQueries({ queryKey: ['analises-solo', talhaoId] }),
      queryClient.invalidateQueries({ queryKey: ['interpretacao-camada', analiseId] }),
    ])
  }

  const cabecalho = (
    <CabecalhoDoTalhao
      talhaoId={talhaoId}
      talhao={pagina.talhao}
      fazenda={pagina.fazenda}
      trilha={[{ rotulo: 'Revisar leitura do laudo' }]}
      titulo="Revisar leitura do laudo"
      descricao={
        laudo ? (
          <>
            {laudo.fileName}
            {laudo.labName ? `, do laboratório ${laudo.labName}` : ''}.{' '}
            {estadoDaLeitura(laudo)}
          </>
        ) : (
          'Carregando o laudo...'
        )
      }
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
        <Empty className="min-h-[40vh]">
          <EmptyContent>
            <EmptyTitle className="mt-0 text-lg">
              Laudo não encontrado neste talhão
            </EmptyTitle>
            <EmptyDescription>
              Ele pode ter sido excluído ou o link está incorreto.
            </EmptyDescription>
            <Link to={doTalhao} className={cn(buttonVariants(), 'mt-5')}>
              Voltar ao talhão
            </Link>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  if (!camada) {
    const lendo = laudo.extractionStatus === 'PENDING'
    return (
      <div className="space-y-6">
        {cabecalho}
        <Empty className="min-h-[40vh]">
          <EmptyContent>
            <EmptyTitle className="mt-0 text-lg">
              {lendo
                ? 'A IA ainda está lendo este laudo'
                : 'Não há teores lidos para revisar'}
            </EmptyTitle>
            <EmptyDescription>
              {lendo
                ? 'A leitura leva alguns instantes. Volte daqui a pouco para conferir.'
                : 'A leitura automática não conseguiu extrair os teores deste PDF. Você ainda pode digitá-los na calculadora.'}
            </EmptyDescription>
            <Link to={doTalhao} className={cn(buttonVariants(), 'mt-5')}>
              Voltar ao talhão
            </Link>
          </EmptyContent>
        </Empty>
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

        <div className="min-w-0 space-y-4">
          <p className="text-muted-foreground text-sm">
            Confira cada teor com o PDF. Os números aparecem como o laudo imprime; ao
            salvar, o sistema converte para cmolc/dm³ e confere de novo com os índices do
            laudo.
          </p>

          {lista.length > 1 && (
            // No celular, cinco botões empilhados tomariam a tela: vira um seletor.
            <div className="space-y-1.5 sm:hidden">
              <label htmlFor="linha-do-laudo" className="text-sm font-medium">
                {rotuloDoSeletor(lista)}
              </label>
              <select
                id="linha-do-laudo"
                value={String(lista.indexOf(camada))}
                onChange={(e) => setCamadaAtiva(Number(e.target.value))}
                className="border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
              >
                {lista.map((c, indice) => (
                  <option key={c.id} value={String(indice)}>
                    {rotuloLinha(c)}: {SITUACAO[situacaoDaCamada(c)].rotulo.toLowerCase()}
                    {temAlteracao(c, rascunhos[c.id]) ? ' (não salva)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {lista.length > 1 && (
            <fieldset className="m-0 hidden min-w-0 flex-wrap gap-2 border-0 p-0 sm:flex">
              <legend className="sr-only">Camadas do laudo</legend>
              {lista.map((c, indice) => {
                const situacao = SITUACAO[situacaoDaCamada(c)]
                const Icone = situacao.icone
                const ativa = c.id === camada.id
                const pendente = temAlteracao(c, rascunhos[c.id])
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={ativa}
                    onClick={() => setCamadaAtiva(indice)}
                    className={cn(
                      'focus-visible:ring-primary/30 inline-flex h-10 items-center gap-2 rounded-botao max-lg:h-11 border px-4 text-sm font-medium transition-colors focus-visible:ring-4 focus-visible:outline-none',
                      ativa
                        ? 'border-primary bg-primary-subtle text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span className="tabular-nums">{rotuloLinha(c)}</span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 text-xs',
                        situacao.classe,
                      )}
                    >
                      <Icone className="size-3.5" aria-hidden />
                      {situacao.rotulo}
                    </span>
                    {pendente && (
                      <span className="text-primary text-xs">(não salva)</span>
                    )}
                  </button>
                )
              })}
            </fieldset>
          )}

          <Card>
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
                aoLigar={(fieldId, profundidade) => ligar(camada, fieldId, profundidade)}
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
