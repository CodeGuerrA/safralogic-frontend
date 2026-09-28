import { useEffect, useState } from 'react'
import { TriangleAlert, FileCheck2 } from 'lucide-react'
import { listarAnalisesSolo, listarCamadasAnalise } from '@/api/recursos'
import type {
  AnaliseSolo,
  AtributoComFaixa,
  CamadaAnalise,
  IndiceConferido,
  UnidadeSuspeita,
  ValorForaDaFaixa,
} from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { formatarDecimal } from '@/lib/formatadores'

interface SeletorAnaliseExtraidaProps {
  readonly idPrefixo: string
  readonly talhaoId: number
  readonly aoEscolherCamada: (camada: CamadaAnalise, laudo: string) => void
}

const SEM_SELECAO = ''

/**
 * O que o agrônomo relê no laudo quando um índice não bate. SB sai de Ca, Mg e
 * K; T soma o H+Al; V% depende dos dois; o m% é o único que usa o Al — com SB
 * conferida, m% divergente aponta para o alumínio lido errado.
 */
const INDICE: Record<
  IndiceConferido,
  { rotulo: string; unidade: string; releia: string }
> = {
  SUM_OF_BASES: {
    rotulo: 'soma de bases (SB)',
    unidade: ' cmolc/dm³',
    releia: 'Releia Ca, Mg e K.',
  },
  TOTAL_CEC: {
    rotulo: 'CTC a pH 7 (T)',
    unidade: ' cmolc/dm³',
    releia: 'Releia o H+Al e as bases.',
  },
  BASE_SATURATION: {
    rotulo: 'saturação por bases (V%)',
    unidade: '%',
    releia: 'Releia as bases e o H+Al.',
  },
  ALUMINUM_SATURATION: {
    rotulo: 'saturação por alumínio (m%)',
    unidade: '%',
    releia: 'Releia o alumínio trocável.',
  },
}

/**
 * Como cada atributo com faixa plausível aparece no aviso. A unidade é a
 * canônica, a mesma em que o backend grava o valor e a faixa.
 */
const ATRIBUTO: Record<
  AtributoComFaixa,
  { rotulo: string; lido: 'lido' | 'lida'; unidade: string }
> = {
  PH_WATER: { rotulo: 'pH em água', lido: 'lido', unidade: '' },
  SMP_INDEX: { rotulo: 'índice SMP', lido: 'lido', unidade: '' },
  CALCIUM: { rotulo: 'cálcio (Ca)', lido: 'lido', unidade: ' cmolc/dm³' },
  MAGNESIUM: { rotulo: 'magnésio (Mg)', lido: 'lido', unidade: ' cmolc/dm³' },
  POTASSIUM: { rotulo: 'potássio (K)', lido: 'lido', unidade: ' cmolc/dm³' },
  SODIUM: { rotulo: 'sódio (Na)', lido: 'lido', unidade: ' cmolc/dm³' },
  ALUMINUM: { rotulo: 'alumínio (Al)', lido: 'lido', unidade: ' cmolc/dm³' },
  POTENTIAL_ACIDITY: {
    rotulo: 'acidez potencial (H+Al)',
    lido: 'lida',
    unidade: ' cmolc/dm³',
  },
  CLAY: { rotulo: 'argila', lido: 'lida', unidade: '%' },
  ORGANIC_MATTER: { rotulo: 'matéria orgânica', lido: 'lida', unidade: ' g/dm³' },
  BASE_SATURATION: {
    rotulo: 'saturação por bases (V%) impressa',
    lido: 'lida',
    unidade: '%',
  },
  ALUMINUM_SATURATION: {
    rotulo: 'saturação por alumínio (m%) impressa',
    lido: 'lida',
    unidade: '%',
  },
}

const UNIDADE_SUSPEITA: Record<UnidadeSuspeita, string> = {
  MMOLC_DM3: 'mmolc/dm³',
  MG_DM3: 'mg/dm³',
  G_KG: 'g/kg',
}

const ou = new Intl.ListFormat('pt-BR', { type: 'disjunction' })

/**
 * "potássio (K) lido como 117 cmolc/dm³, acima do máximo plausível de 3
 * cmolc/dm³. O laudo pode estar em mg/dm³." Sem unidade que explique o número
 * (vírgula perdida, coluna vizinha), o conselho é reler o valor.
 */
function descreverForaDaFaixa(valor: ValorForaDaFaixa): string {
  const { rotulo, lido, unidade } = ATRIBUTO[valor.attribute]
  const acima = valor.value > valor.maximum
  const limite = acima
    ? `acima do máximo plausível de ${formatarDecimal(valor.maximum)}${unidade}`
    : `abaixo do mínimo plausível de ${formatarDecimal(valor.minimum)}${unidade}`
  const conselho =
    valor.suspectedUnits.length > 0
      ? `O laudo pode estar em ${ou.format(valor.suspectedUnits.map((u) => UNIDADE_SUSPEITA[u]))}.`
      : 'Releia o valor no laudo.'
  return `${rotulo} ${lido} como ${formatarDecimal(valor.value)}${unidade}, ${limite}. ${conselho}`
}

/**
 * O laudo pode organizar os resultados por profundidade (padrão do Cerrado) ou
 * por amostra numerada (padrão do Sul). Só a ordem da linha existe sempre.
 */
function rotuloLinha(camada: CamadaAnalise): string {
  if (camada.depthFromCm != null && camada.depthToCm != null) {
    return `${camada.depthFromCm}–${camada.depthToCm} cm`
  }
  return camada.sampleLabel ?? `Linha ${camada.rowIndex + 1}`
}

/** Rótulo do campo muda com o que o laudo traz, para não pedir "profundidade" de uma amostra. */
function rotuloDoSeletor(camadas: readonly CamadaAnalise[]): string {
  return camadas.some((c) => c.depthFromCm != null) ? 'Profundidade' : 'Amostra'
}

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
        setAnalises(lista.filter((a) => a.extractionStatus === 'EXTRACTED'))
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
    setOrigem(null)
    if (id === SEM_SELECAO) return

    const resposta = await listarCamadasAnalise(Number(id)).catch(() => [])
    const encontradas = Array.isArray(resposta) ? resposta : []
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
              {camadaDivergenteSemDetalhe.maxDivergencePct != null
                ? ` (diferença de até ${camadaDivergenteSemDetalhe.maxDivergencePct}%)`
                : ''}
              . Confira os teores antes de usar o resultado.
            </span>
          </p>
        )
      )}
    </div>
  )
}
