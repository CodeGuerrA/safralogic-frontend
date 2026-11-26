import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FileSearch, TriangleAlert } from 'lucide-react'
import type { AnaliseSolo, CamadaAnalise } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { camadasDaAnaliseOptions, useLaudosDoTalhao } from '@/features/talhoes/data/laudo'
import { formatarDecimal } from '@/lib/formatadores'
import {
  ehLaudoDeVariasAmostras,
  INDICE,
  descreverForaDaFaixa,
  rotuloDoSeletor,
  rotuloLinha,
} from '@/features/talhoes/laudo/leituraDoLaudo'
import { CLASSE_SELECT } from './instrumento/painel'

interface SeletorAnaliseExtraidaProps {
  readonly idPrefixo: string
  readonly talhaoId: number
  readonly aoEscolherCamada: (camada: CamadaAnalise, laudo: string) => void
}

const SEM_SELECAO = ''

/** Revisado também serve: é a leitura conferida pelo agrônomo. */
function aproveitavel(analise: AnaliseSolo) {
  return analise.extractionStatus === 'EXTRACTED' || analise.extractionStatus === 'REVIEWED'
}

/** Do mais recente ao mais antigo: com muitos laudos, o último enviado vem primeiro. */
function maisRecentesPrimeiro(analises: readonly AnaliseSolo[]) {
  return [...analises].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/**
 * Origem dos teores: preenche a amostra a partir de um laudo já lido pelo sistema,
 * no lugar da digitação. A seção está sempre na tela e diz em que estado está:
 * carregando (esqueleto da mesma altura), sem laudo (e como enviar), erro (com
 * "Tentar de novo" e "Digitar os teores à mão") ou com laudos (o seletor).
 *
 * Os teores chegam do backend já em cmolc/dm³ e a argila em % — aqui não se
 * converte nada, para não haver duas regras de conversão no sistema.
 */
export function SeletorAnaliseExtraida({
  idPrefixo,
  talhaoId,
  aoEscolherCamada,
}: SeletorAnaliseExtraidaProps) {
  const laudos = useLaudosDoTalhao(talhaoId)
  const [analiseId, setAnaliseId] = useState<string>(SEM_SELECAO)
  /** A camada escolhida no seletor; controlada, para trocar de laudo limpar a escolha (M4). */
  const [camadaEscolhida, setCamadaEscolhida] = useState<string>('')
  const [origem, setOrigem] = useState<{ laudo: string; camada: string } | null>(null)
  const [aMao, setAMao] = useState(false)
  const jaAplicadoDe = useRef<string | null>(null)

  const analises = useMemo(
    () => maisRecentesPrimeiro((Array.isArray(laudos.data) ? laudos.data : []).filter(aproveitavel)),
    [laudos.data],
  )

  const consultaCamadas = useQuery(
    camadasDaAnaliseOptions(Number(analiseId), analiseId !== SEM_SELECAO),
  )
  const lidas = useMemo(
    () => (Array.isArray(consultaCamadas.data) ? consultaCamadas.data : []),
    [consultaCamadas.data],
  )
  // EXT-09: no laudo de várias amostras, só as ligadas a este talhão são dele.
  const variasAmostras = ehLaudoDeVariasAmostras(lidas)
  const camadas = useMemo(
    () => (variasAmostras ? lidas.filter((camada) => camada.fieldId === talhaoId) : lidas),
    [lidas, variasAmostras, talhaoId],
  )
  const semAmostraDoTalhao = variasAmostras && camadas.length === 0
  const nomeDoLaudo = analises.find((a) => String(a.id) === analiseId)?.fileName ?? 'laudo'

  function aplicar(camada: CamadaAnalise | undefined) {
    if (!camada) return
    setOrigem({ laudo: nomeDoLaudo, camada: rotuloLinha(camada) })
    aoEscolherCamada(camada, nomeDoLaudo)
  }

  // Uma camada só: não faz sentido pedir para a pessoa escolher.
  useEffect(() => {
    if (analiseId === SEM_SELECAO || consultaCamadas.isPending) return
    if (camadas.length !== 1 || jaAplicadoDe.current === analiseId) return
    jaAplicadoDe.current = analiseId
    const unica = camadas[0]!
    setOrigem({ laudo: nomeDoLaudo, camada: rotuloLinha(unica) })
    aoEscolherCamada(unica, nomeDoLaudo)
  }, [analiseId, camadas, consultaCamadas.isPending, nomeDoLaudo, aoEscolherCamada])

  function escolherAnalise(id: string) {
    setAnaliseId(id)
    setCamadaEscolhida('')
    setOrigem(null)
    jaAplicadoDe.current = null
  }

  if (laudos.isPending) {
    return (
      <div role="status" aria-label="Buscando os laudos do talhão" className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="rounded-controle h-11 w-full" />
      </div>
    )
  }

  if (laudos.isError && !aMao) {
    return (
      <div role="alert" className="space-y-3">
        <p className="text-destructive-strong flex items-start gap-2 text-sm font-medium">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          Não deu para buscar os laudos
        </p>
        <p className="text-muted-foreground text-sm">
          Você pode tentar de novo ou digitar os teores à mão.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" className="sm:min-w-44" onClick={() => void laudos.refetch()}>
            Tentar de novo
          </Button>
          <Button variant="secondary" className="sm:min-w-44" onClick={() => setAMao(true)}>
            Digitar os teores à mão
          </Button>
        </div>
      </div>
    )
  }

  if (laudos.isError) {
    return <p className="text-muted-foreground text-sm">Os teores serão digitados à mão.</p>
  }

  if (analises.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-foreground flex items-start gap-2 text-sm font-medium">
          <FileSearch className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
          Nenhum laudo lido neste talhão
        </p>
        <p className="text-muted-foreground text-sm">
          Envie o laudo na ficha do talhão e os teores vêm preenchidos. Ou digite abaixo.
        </p>
        <Link
          to={`/talhoes/${talhaoId}?aba=laudos`}
          className={buttonVariants({ variant: 'secondary' })}
        >
          Enviar laudo
        </Link>
      </div>
    )
  }

  const valoresForaDaFaixa = camadas.flatMap((camada) =>
    (camada.outOfRangeValues ?? []).map((valor) => ({ camada, valor })),
  )
  const indicesDivergentes = camadas.flatMap((camada) =>
    (camada.indexChecks ?? [])
      .filter((check) => check.status === 'DIVERGENT')
      .map((check) => ({ camada, check })),
  )
  // Camadas extraídas antes da conferência por índice só têm o resumo.
  const camadaDivergenteSemDetalhe = camadas.find(
    (c) => c.consistencyStatus === 'DIVERGENT' && !c.indexChecks,
  )

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefixo}-analise`}>Preencher a partir de um laudo</Label>
        <select
          id={`${idPrefixo}-analise`}
          value={analiseId}
          onChange={(e) => escolherAnalise(e.target.value)}
          title={analiseId === SEM_SELECAO ? undefined : nomeDoLaudo}
          className={CLASSE_SELECT}
        >
          <option value={SEM_SELECAO}>Digitar os teores manualmente</option>
          {analises.map((a) => (
            <option key={a.id} value={String(a.id)}>
              {a.fileName}
              {a.labName ? `, ${a.labName}` : ''}
            </option>
          ))}
        </select>
      </div>

      {analiseId !== SEM_SELECAO && consultaCamadas.isPending && (
        <Skeleton role="status" aria-label="Buscando as camadas do laudo" className="rounded-controle h-11 w-full" />
      )}

      {analiseId !== SEM_SELECAO && consultaCamadas.isError && (
        <div role="alert" className="space-y-3">
          <p className="text-destructive-strong flex items-start gap-2 text-sm font-medium">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            Não deu para ler as camadas deste laudo
          </p>
          <Button variant="secondary" onClick={() => void consultaCamadas.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}

      {camadas.length > 1 && (
        <div className="space-y-2">
          <Label htmlFor={`${idPrefixo}-camada`}>{rotuloDoSeletor(camadas)}</Label>
          <select
            id={`${idPrefixo}-camada`}
            value={camadaEscolhida}
            onChange={(e) => {
              setCamadaEscolhida(e.target.value)
              aplicar(camadas[Number(e.target.value)])
            }}
            className={CLASSE_SELECT}
          >
            <option value="" disabled>
              Escolha {rotuloDoSeletor(camadas) === 'Amostra' ? 'a amostra' : 'a profundidade'}
            </option>
            {camadas.map((c, i) => (
              // A ordem da linha é a única chave que sempre existe: laudo por
              // amostra não tem profundidade, e duas linhas nulas colidiriam.
              <option key={c.rowIndex} value={String(i)}>
                {rotuloLinha(c)}
              </option>
            ))}
          </select>
        </div>
      )}

      {semAmostraDoTalhao && (
        <p className="text-muted-foreground text-sm">
          Este laudo tem várias amostras e nenhuma está ligada a este talhão. Ligue cada
          amostra ao talhão dela na revisão do laudo.
        </p>
      )}

      {origem && (
        <dl className="text-sm" aria-label="Campos preenchidos a partir do laudo">
          <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 min-[360px]:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="text-muted-foreground">Laudo</dt>
            <dd className="text-foreground min-w-0 font-medium break-words">{origem.laudo}</dd>
          </div>
          <div className="mt-1 grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 min-[360px]:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="text-muted-foreground">Camada</dt>
            <dd className="text-foreground min-w-0 font-medium break-words">{origem.camada}</dd>
          </div>
        </dl>
      )}

      {valoresForaDaFaixa.length > 0 || indicesDivergentes.length > 0 ? (
        // Um aviso só: o valor impossível vem primeiro porque costuma explicar
        // a divergência dos índices logo abaixo.
        <div
          role="alert"
          className="text-destructive-strong flex items-start gap-2 text-sm"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="space-y-3">
            {valoresForaDaFaixa.length > 0 && (
              <div className="space-y-1">
                <p>
                  Alguns valores lidos estão fora da faixa plausível para solos. Confira
                  no laudo antes de usar o resultado. Solos orgânicos, calcários ou
                  sódicos podem passar desses limites.
                </p>
                <ul className="list-disc space-y-0.5 pl-4 tabular-nums">
                  {valoresForaDaFaixa.map(({ camada, valor }) => (
                    <li key={`${camada.rowIndex}-${valor.attribute}`}>
                      {rotuloLinha(camada)}: {descreverForaDaFaixa(valor)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {indicesDivergentes.length > 0 && (
              <div className="space-y-1">
                <p>
                  Os índices que o sistema recalculou não batem com os que o laudo
                  imprime. Confira estas colunas antes de usar o resultado:
                </p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {indicesDivergentes.map(({ camada, check }) => {
                    const indice = INDICE[check.index]
                    return (
                      <li key={`${camada.rowIndex}-${check.index}`}>
                        {rotuloLinha(camada)}: {indice.rotulo} recalculada em{' '}
                        <span className="tabular-nums">
                          {formatarDecimal(check.calculated)}
                          {indice.unidade}
                        </span>
                        , o laudo imprime{' '}
                        <span className="tabular-nums">
                          {formatarDecimal(check.declared)}
                          {indice.unidade}
                        </span>
                        . {indice.releia}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      ) : (
        camadaDivergenteSemDetalhe && (
          <p
            role="alert"
            className="text-destructive-strong flex items-start gap-2 text-sm"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Os índices que o sistema recalculou não batem com os que o laudo declara
              {camadaDivergenteSemDetalhe.maxDivergencePct == null
                ? ''
                : ` (diferença de até ${camadaDivergenteSemDetalhe.maxDivergencePct}%)`}
              . Confira os teores antes de usar o resultado.
            </span>
          </p>
        )
      )}
    </div>
  )
}
