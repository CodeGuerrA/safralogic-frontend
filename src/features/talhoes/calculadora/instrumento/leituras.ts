import {
  ROTULO_CLASSE_BALANCO,
  ROTULO_INDICACAO_GESSAGEM,
  type BalancoCations,
  type CalagemMg,
  type CalagemSmp,
  type CustoCorrecao,
  type IndicadorBalancoCations,
  type IndicesFertilidade,
  type PassoCalculo,
  type RecomendacaoCalagem,
  type RecomendacaoGessagem,
  type ReferenciaMetodo,
} from '@/api/tipos'
import { formatarDecimal } from '@/lib/formatadores'
import { ROTULO_TOTAL_NA_AREA } from './rotulosDoResultado'
import type { LeituraVisor } from './tiposDoVisor'

/**
 * O que o visor e a conta passo a passo mostram de um resultado do backend. Os números passam
 * como vieram — texto na escala que a calculadora decidiu ("3.00") —, e nada é
 * recalculado aqui: estas funções só escolhem o que vai para o número grande, o
 * que vai para as leituras menores e que frase explica cada um.
 */
export interface LeituraResultado {
  readonly principal: LeituraVisor
  readonly secundarias: readonly LeituraVisor[]
  readonly avisos: readonly string[]
  readonly passos: readonly PassoCalculo[]
  readonly metodo: ReferenciaMetodo
}

const CMOLC = 'cmolc/dm³'
const SEM_ALUMINIO = 'exige o alumínio trocável no laudo'

function avisosDe(...textos: (string | null | undefined)[]): string[] {
  return textos.filter((texto): texto is string => !!texto)
}

export function leituraIndices(resultado: IndicesFertilidade): LeituraResultado {
  return {
    principal: {
      rotulo: 'Saturação por bases (V)',
      valor: resultado.baseSaturation,
      unidade: '%',
    },
    secundarias: [
      { rotulo: 'Soma de bases (SB)', valor: resultado.sumOfBases, unidade: CMOLC },
      {
        rotulo: 'CTC efetiva (t)',
        valor: resultado.effectiveCec ?? undefined,
        unidade: CMOLC,
        nota: resultado.effectiveCec == null ? SEM_ALUMINIO : undefined,
      },
      { rotulo: 'CTC a pH 7 (T)', valor: resultado.totalCec, unidade: CMOLC },
      {
        rotulo: 'Saturação por alumínio (m)',
        valor: resultado.aluminumSaturation ?? undefined,
        unidade: '%',
        nota:
          resultado.aluminumSaturation == null
            ? SEM_ALUMINIO
            : (resultado.aluminumSaturationDescription ?? undefined),
      },
      {
        rotulo: 'Saturação por sódio (PST)',
        valor: resultado.sodiumSaturation ?? undefined,
        unidade: '%',
        nota:
          resultado.sodiumSaturation == null
            ? 'exige o sódio no laudo'
            : (resultado.sodiumSaturationDescription ?? undefined),
      },
    ],
    avisos: [],
    passos: resultado.steps ?? [],
    metodo: resultado.method,
  }
}

/** "adequado, faixa 2 a 5%" ou "acima da faixa de 2 a 3%"; sem valor, o motivo do backend. */
function notaIndicador(
  indicador: IndicadorBalancoCations,
  unidade = '',
): string | undefined {
  if (indicador.value == null || !indicador.interpretation)
    return indicador.reason ?? undefined
  const faixa = `${formatarDecimal(indicador.adequateLowerBound)} a ${formatarDecimal(indicador.adequateUpperBound)}${unidade}`
  const classe = ROTULO_CLASSE_BALANCO[indicador.interpretation].toLowerCase()
  return indicador.interpretation === 'ADEQUATE'
    ? `${classe}, faixa ${faixa}`
    : `${classe} de ${faixa}`
}

function leituraIndicador(
  rotulo: string,
  indicador: IndicadorBalancoCations,
  unidade?: string,
): LeituraVisor {
  return {
    rotulo,
    valor: indicador.value ?? undefined,
    unidade,
    nota: notaIndicador(indicador, unidade ?? ''),
  }
}

export function leituraBalanco(resultado: BalancoCations): LeituraResultado {
  const potassio = leituraIndicador('K na CTC', resultado.potassiumSaturation, '%')
  const cerrado = resultado.potassiumSaturationCerrado
  // As duas faixas do Boletim Técnico 2 para o K, lado a lado (decisão de 28/09).
  const notaCerrado = cerrado?.value == null ? undefined : notaIndicador(cerrado, '%')
  return {
    principal: leituraIndicador('Relação Ca/Mg', resultado.calciumMagnesiumRatio),
    secundarias: [
      leituraIndicador('Relação Ca/K', resultado.calciumPotassiumRatio),
      leituraIndicador('Relação Mg/K', resultado.magnesiumPotassiumRatio),
      leituraIndicador('Relação (Ca+Mg)/K', resultado.calciumPlusMagnesiumPotassiumRatio),
      leituraIndicador('Ca na CTC', resultado.calciumSaturation, '%'),
      leituraIndicador('Mg na CTC', resultado.magnesiumSaturation, '%'),
      notaCerrado
        ? { ...potassio, nota: `${potassio.nota}; Cerrado (Tabela 5A): ${notaCerrado}` }
        : potassio,
    ],
    avisos: [],
    passos: resultado.steps ?? [],
    metodo: resultado.method,
  }
}

const NC_DO_MANUAL = 'NC do manual (0–20 cm, área total)'

/** CALC-10: o custo em reais ao lado da dose; a tonelada efetiva só existe no calcário. */
function custosDe(custo: CustoCorrecao | null | undefined): LeituraVisor[] {
  if (!custo) return []
  return [
    { rotulo: 'Custo por hectare', valor: custo.costPerHectare, unidade: 'R$/ha' },
    {
      rotulo: 'Custo do talhão',
      valor: custo.totalCost ?? undefined,
      unidade: 'R$',
      nota: custo.totalCost == null ? 'informe a área' : undefined,
    },
    ...(custo.effectiveTonCost
      ? [
          {
            rotulo: 'Custo da tonelada efetiva',
            valor: custo.effectiveTonCost,
            unidade: 'R$/t',
            nota: 'compara calcários de PRNT diferentes',
          },
        ]
      : []),
  ]
}

function totalDoTalhao(total: string | null | undefined): LeituraVisor {
  return {
    rotulo: ROTULO_TOTAL_NA_AREA,
    valor: total ?? undefined,
    unidade: 't',
    nota: total == null ? 'informe a área' : undefined,
  }
}

export function leituraCalagem(resultado: RecomendacaoCalagem): LeituraResultado {
  const semCalagem = Number(resultado.dosePerHectareTons) === 0
  return {
    principal: {
      rotulo: 'Dose a aplicar',
      valor: resultado.dosePerHectareTons,
      unidade: 't/ha',
      nota: semCalagem
        ? 'Não precisa de calagem: a saturação já está no alvo.'
        : undefined,
    },
    secundarias: [
      totalDoTalhao(resultado.totalTons),
      {
        rotulo: NC_DO_MANUAL,
        valor: resultado.referenceDosePerHectareTons,
        unidade: 't/ha',
      },
      {
        rotulo: 'Saturação atual (V1)',
        valor: resultado.currentBaseSaturation,
        unidade: '%',
      },
      { rotulo: 'CTC a pH 7 (T)', valor: resultado.totalCec, unidade: CMOLC },
      ...custosDe(resultado.cost),
    ],
    avisos: avisosDe(resultado.regionWarning),
    passos: resultado.steps ?? [],
    metodo: resultado.method,
  }
}

export function leituraCalagemSmp(resultado: CalagemSmp): LeituraResultado {
  const semCalagem = Number(resultado.dosePerHectareTons) === 0
  return {
    principal: {
      rotulo: 'Dose a aplicar',
      valor: resultado.dosePerHectareTons,
      unidade: 't/ha',
      nota: semCalagem
        ? 'Não precisa de calagem: a tabela não indica calcário para este índice SMP e este pH.'
        : undefined,
    },
    secundarias: [
      ...(resultado.lowBuffer
        ? [
            {
              rotulo: 'Dose pela MO e pelo Al',
              valor: resultado.lowBuffer.dosePerHectareTons,
              unidade: 't/ha',
              nota: 'a do manual para solo arenoso ou pobre em MO',
            },
          ]
        : []),
      totalDoTalhao(resultado.totalTons),
      {
        rotulo: 'Dose da tabela (PRNT 100%)',
        valor: resultado.tabulatedDoseTons,
        unidade: 't/ha',
      },
      {
        rotulo: NC_DO_MANUAL,
        valor: resultado.referenceDosePerHectareTons,
        unidade: 't/ha',
      },
      ...custosDe(resultado.cost),
    ],
    avisos: avisosDe(
      resultado.regionWarning,
      resultado.lowBufferWarning,
      resultado.noTillWarning,
    ),
    passos: resultado.steps ?? [],
    metodo: resultado.method,
  }
}

const FONTE_DO_Y: Record<CalagemMg['bufferCapacitySource'], string> = {
  REMAINING_PHOSPHORUS: 'pelo P-rem',
  CLAY: 'pela argila',
}

export function leituraCalagemMg(resultado: CalagemMg): LeituraResultado {
  const semCalagem = Number(resultado.dosePerHectareTons) === 0
  return {
    principal: {
      rotulo: 'Dose a aplicar',
      valor: resultado.dosePerHectareTons,
      unidade: 't/ha',
      nota: semCalagem
        ? 'Não precisa de calagem: o Al está dentro do tolerado e o Ca+Mg atende o X.'
        : undefined,
    },
    secundarias: [
      totalDoTalhao(resultado.totalTons),
      {
        rotulo: NC_DO_MANUAL,
        valor: resultado.referenceDosePerHectareTons,
        unidade: 't/ha',
      },
      {
        rotulo: 'Correção da acidez (CA)',
        valor: resultado.acidityCorrectionTons,
        unidade: 't/ha',
      },
      {
        rotulo: 'Correção de Ca+Mg (CD)',
        valor: resultado.deficiencyCorrectionTons,
        unidade: 't/ha',
      },
      {
        rotulo: `Y ${FONTE_DO_Y[resultado.bufferCapacitySource]}`,
        valor: resultado.bufferCapacity,
        unidade: '',
      },
      ...custosDe(resultado.cost),
    ],
    avisos: avisosDe(resultado.regionWarning, ...(resultado.cropWarnings ?? [])),
    passos: resultado.steps ?? [],
    metodo: resultado.method,
  }
}

export function leituraGessagem(resultado: RecomendacaoGessagem): LeituraResultado {
  const indicada = resultado.recommendation === 'RECOMMENDED'
  return {
    principal: {
      // A dose sai sempre; o rótulo não pode sugerir aplicar quando não há indicação.
      rotulo: indicada ? 'Dose de gesso' : 'Dose de gesso, caso decida aplicar',
      valor: resultado.dosePerHectareKg,
      unidade: 'kg/ha',
      nota: `${ROTULO_INDICACAO_GESSAGEM[resultado.recommendation]}: ${resultado.recommendationReason}`,
    },
    secundarias: [
      {
        rotulo: ROTULO_TOTAL_NA_AREA,
        valor: resultado.totalKg ?? undefined,
        unidade: 'kg',
        nota: resultado.totalKg == null ? 'informe a área' : undefined,
      },
      ...custosDe(resultado.cost),
    ],
    avisos: avisosDe(resultado.regionWarning),
    passos: resultado.steps ?? [],
    metodo: resultado.method,
  }
}
