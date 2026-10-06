import { useEffect, useState } from 'react'
import { TriangleAlert, FileCheck2 } from 'lucide-react'
import { listarAnalisesSolo, listarCamadasAnalise } from '@/api/recursos'
import type { AnaliseSolo, CamadaAnalise } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { formatarDecimal } from '@/lib/formatadores'
import {
  ehLaudoDeVariasAmostras,
  INDICE,
  descreverForaDaFaixa,
  rotuloDoSeletor,
  rotuloLinha,
} from '@/features/talhoes/laudo/leituraDoLaudo'

interface SeletorAnaliseExtraidaProps {
  readonly idPrefixo: string
  readonly talhaoId: number
  readonly aoEscolherCamada: (camada: CamadaAnalise, laudo: string) => void
}

const SEM_SELECAO = ''

/**
 * Preenche a amostra a partir de um laudo já lido pelo sistema, no lugar da
 * digitação. Só aparece quando existe laudo extraído: sem isso, o formulário
 * continua exatamente como era.
 *
 * Os teores chegam do backend já em cmolc/dm³ e a argila em % — aqui não se
 * converte nada, para não haver duas regras de conversão no sistema.
 */
export function SeletorAnaliseExtraida({
  idPrefixo,
  talhaoId,
  aoEscolherCamada,
}: SeletorAnaliseExtraidaProps) {
  const [analises, setAnalises] = useState<AnaliseSolo[]>([])
  const [camadas, setCamadas] = useState<CamadaAnalise[]>([])
  const [semAmostraDoTalhao, setSemAmostraDoTalhao] = useState(false)
  const [analiseId, setAnaliseId] = useState<string>(SEM_SELECAO)
  const [origem, setOrigem] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true
    void listarAnalisesSolo(talhaoId)
      .then((todas) => {
        // Blindagem: se a resposta vier fora do formato, o seletor some em vez
        // de derrubar a calculadora inteira. Digitar à mão continua possível.
        if (!ativo) return
        const lista = Array.isArray(todas) ? todas : []
        // Revisado também serve: é a leitura conferida pelo agrônomo.
        setAnalises(
          lista.filter(
            (a) => a.extractionStatus === 'EXTRACTED' || a.extractionStatus === 'REVIEWED',
          ),
        )
      })
      .catch(() => {
        if (ativo) setAnalises([])
      })
    return () => {
      ativo = false
    }
  }, [talhaoId])

  async function escolherAnalise(id: string) {
    setAnaliseId(id)
    setCamadas([])
    setSemAmostraDoTalhao(false)
    setOrigem(null)
    if (id === SEM_SELECAO) return

    const resposta = await listarCamadasAnalise(Number(id)).catch(() => [])
    const lidas = Array.isArray(resposta) ? resposta : []
    // EXT-09: no laudo de várias amostras, só as ligadas a este talhão são dele.
    const variasAmostras = ehLaudoDeVariasAmostras(lidas)
    const encontradas = variasAmostras
      ? lidas.filter((camada) => camada.fieldId === talhaoId)
      : lidas
    setSemAmostraDoTalhao(variasAmostras && encontradas.length === 0)
    setCamadas(encontradas)

    // Uma camada só: não faz sentido pedir para o usuário escolher.
    if (encontradas.length === 1) {
      aplicar(encontradas[0], Number(id))
    }
  }

  function aplicar(camada: CamadaAnalise | undefined, id: number) {
    if (!camada) return
    const laudo = analises.find((a) => a.id === id)?.fileName ?? 'laudo'
    setOrigem(`${laudo} · ${rotuloLinha(camada)}`)
    aoEscolherCamada(camada, laudo)
  }

  if (analises.length === 0) return null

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
    <div className="border-border bg-muted/40 space-y-3 rounded-lg border p-4">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefixo}-analise`}>Preencher a partir de um laudo</Label>
        <select
          id={`${idPrefixo}-analise`}
          value={analiseId}
          onChange={(e) => void escolherAnalise(e.target.value)}
          className="border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
        >
          <option value={SEM_SELECAO}>Digitar os teores manualmente</option>
          {analises.map((a) => (
            <option key={a.id} value={String(a.id)}>
              {a.fileName}
              {a.labName ? ` — ${a.labName}` : ''}
            </option>
          ))}
        </select>
        <p className="text-muted-foreground text-xs">
          Os teores vêm do laudo já convertidos para cmolc/dm³. Confira antes de calcular:
          você pode corrigir qualquer campo.
        </p>
      </div>

      {camadas.length > 1 && (
        <div className="space-y-2">
          <Label htmlFor={`${idPrefixo}-camada`}>{rotuloDoSeletor(camadas)}</Label>
          <select
            id={`${idPrefixo}-camada`}
            onChange={(e) =>
              aplicar(camadas[Number(e.target.value)], Number(analiseId))
            }
            defaultValue=""
            className="border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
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
        <p className="text-muted-foreground text-xs">
          Este laudo tem várias amostras e nenhuma está ligada a este talhão. Ligue cada
          amostra ao talhão dela na revisão do laudo.
        </p>
      )}

      {origem && (
        <p className="text-primary flex items-start gap-2 text-xs font-medium">
          <FileCheck2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Campos preenchidos a partir de {origem}</span>
        </p>
      )}

      {valoresForaDaFaixa.length > 0 || indicesDivergentes.length > 0 ? (
        // Um aviso só: o valor impossível vem primeiro porque costuma explicar
        // a divergência dos índices logo abaixo.
        <div
          role="alert"
          className="text-destructive-strong flex items-start gap-2 text-xs"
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
            className="text-destructive-strong flex items-start gap-2 text-xs"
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
