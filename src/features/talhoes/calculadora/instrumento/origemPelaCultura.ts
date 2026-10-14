import { ROTULO_PH_ALVO, type PadroesDaCultura } from '@/api/tipos'
import { lerDecimal } from '@/lib/formatadores'

/** Campos que a cultura do talhão pode preencher (CALC-09). O PRNT nunca está aqui. */
export type CampoDaCultura = CampoDaCalagem | CampoDoGesso

type CampoDaCalagem = 'targetPh' | 'targetBaseSaturation' | 'limingCrop'
type CampoDoGesso = 'cropCycleType' | 'gypsumCrop'

export interface OrigemDoValor {
  /** cultura: o valor é o do manual; alterado: o agrônomo trocou; motivo: o manual não dá valor. */
  readonly tipo: 'cultura' | 'alterado' | 'motivo'
  readonly texto: string
  /** Observação do manual que muda a escolha (rotação no RS/SC). */
  readonly nota?: string
}

interface ValorDoManual {
  readonly valor: string
  readonly comoTexto: string
  readonly fonte: string
  readonly nota?: string | null
}

/** O valor do manual, o motivo de o manual não dar valor, ou nada. */
type DoManual = ValorDoManual | string | null

const ROTULO_CICLO = { ANNUAL: 'ciclo anual', PERENNIAL: 'ciclo perene' } as const

/** Calagem: pH, V2 ou a cultura da tabela; sem calagem na região, o motivo. */
function daCalagem(padroes: PadroesDaCultura, campo: CampoDaCalagem): DoManual {
  const alvo = padroes.liming
  if (!alvo) return padroes.limingReason ?? null
  switch (campo) {
    case 'targetPh':
      return alvo.targetPh
        ? {
            valor: alvo.targetPh,
            comoTexto: ROTULO_PH_ALVO[alvo.targetPh],
            fonte: alvo.source,
            nota: alvo.note,
          }
        : null
    case 'targetBaseSaturation':
      return alvo.targetBaseSaturation == null
        ? null
        : {
            valor: String(alvo.targetBaseSaturation),
            comoTexto: `V2 ${alvo.targetBaseSaturation}%`,
            fonte: alvo.source,
          }
    case 'limingCrop':
      return alvo.limingCrop
        ? {
            valor: alvo.limingCrop.code,
            comoTexto: alvo.limingCrop.label,
            fonte: alvo.source,
          }
        : null
  }
}

/** Gesso: ciclo da CT 32 ou cultura do Boletim 100. Sem gesso, vale o mesmo motivo da calagem. */
function doGesso(
  padroes: PadroesDaCultura,
  campo: CampoDoGesso,
  rotular: (valor: string) => string,
): DoManual {
  const gesso = padroes.gypsum
  if (!gesso) return padroes.limingReason ?? null
  if (campo === 'cropCycleType') {
    return gesso.cropCycleType
      ? {
          valor: gesso.cropCycleType,
          comoTexto: ROTULO_CICLO[gesso.cropCycleType],
          fonte: gesso.cycleSource ?? '',
        }
      : (gesso.cycleReason ?? null)
  }
  return {
    valor: gesso.boletim100Crop,
    comoTexto: rotular(gesso.boletim100Crop),
    fonte: gesso.boletim100Source,
  }
}

/** O valor que o manual dá para o campo, ou o motivo de não dar; nada quando o campo não é do método da região. */
function doManual(
  padroes: PadroesDaCultura,
  campo: CampoDaCultura,
  rotular: (valor: string) => string,
): DoManual {
  if (campo === 'cropCycleType' || campo === 'gypsumCrop')
    return doGesso(padroes, campo, rotular)
  return daCalagem(padroes, campo)
}

/** Mesmo valor? O V2 é número digitado: "50,0" e "50" são o mesmo alvo. */
function mesmoValor(campo: CampoDaCultura, atual: string, doManual: string): boolean {
  if (campo !== 'targetBaseSaturation') return atual === doManual
  const lido = lerDecimal(atual)
  return lido.tipo === 'numero' && lido.valor === Number(doManual)
}

/**
 * De onde vem o valor de um campo que a cultura do talhão preenche: a cultura e o
 * manual, o aviso de que o agrônomo trocou, ou o motivo de o manual não dar valor.
 */
export function origemPelaCultura(
  padroes: PadroesDaCultura | null | undefined,
  campo: CampoDaCultura,
  valorAtual: string,
  rotular: (valor: string) => string = (valor) => valor,
): OrigemDoValor | null {
  if (!padroes) return null
  const manual = doManual(padroes, campo, rotular)
  if (manual == null) return null
  if (typeof manual === 'string') return { tipo: 'motivo', texto: manual }
  const cultura = padroes.cropLabel ?? ''
  if (mesmoValor(campo, valorAtual, manual.valor)) {
    return {
      tipo: 'cultura',
      texto: `Pela cultura do talhão (${cultura}): ${manual.fonte}.`,
      ...(manual.nota ? { nota: manual.nota } : {}),
    }
  }
  return {
    tipo: 'alterado',
    texto: `Você alterou: a cultura do talhão (${cultura}) pede ${manual.comoTexto} (${manual.fonte}).`,
  }
}
