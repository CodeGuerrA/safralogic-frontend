import type { z } from 'zod'
import type {
  AmostraSolo,
  CalagemSmpRequest,
  CicloCultura,
  EntradaCalagem,
  EntradaCalagemMg,
  EntradaGessagem,
  EntradaGessagemBoletim100,
  MetodoGesso,
  PrecoProduto,
  PhAlvo,
  UnidadeArgila,
  UnidadeCation,
} from '@/api/tipos'
import { lerDecimal } from '@/lib/formatadores'
import {
  amostraSchema,
  calagemMgSchema,
  calagemSchema,
  calagemSmpSchema,
  gessagemBoletim100Schema,
  gessagemSchema,
} from '../schemas'

/** Campos digitados; ficam como texto até a montagem para aceitar a vírgula do laudo. */
export const CAMPOS_NUMERICOS = [
  'calcium',
  'magnesium',
  'potassium',
  'sodium',
  'aluminum',
  'potentialAcidity',
  'targetBaseSaturation',
  'limestonePrnt',
  'incorporationDepthCm',
  'coveredSurfacePercent',
  'areaHectares',
  'smpIndex',
  'clayContent',
  'subsurfaceAluminumSaturation',
  'subsurfaceCalcium',
  'remainingPhosphorus',
  'limingClayContent',
  'maxAluminumSaturation',
  'requiredCalciumMagnesium',
  'organicMatter',
  'limestonePrice',
  'limestoneFreight',
  'gypsumPrice',
  'gypsumFreight',
] as const

export type CampoNumerico = (typeof CAMPOS_NUMERICOS)[number]

/**
 * Tudo o que a calculadora do talhão recebe, num estado só: trocar de método não
 * apaga o que já foi digitado, e o mesmo calcário (PRNT, aplicação) e a mesma
 * área valem para a calagem pelos dois métodos.
 */
export type EntradasCalculadora = Readonly<Record<CampoNumerico, string>> & {
  readonly unit: UnidadeCation
  readonly targetPh: PhAlvo
  readonly clayUnit: UnidadeArgila
  readonly cropCycleType: CicloCultura
  readonly calciumUnit: UnidadeCation
  /** Argila de 0–20 cm da calagem de MG — não é a de 20–40 cm do gesso. */
  readonly limingClayUnit: UnidadeArgila
  /** Código da cultura do Quadro 8.1; vazio quando nenhuma foi escolhida. */
  readonly limingCrop: string
  /** Manual do gesso: abre no da região (SP: Boletim 100) e o agrônomo pode trocar. */
  readonly gypsumMethod: MetodoGesso
  /** Cultura do Boletim 100 para o limite de Al; vazio vale o critério geral. */
  readonly gypsumCrop: string
}

/** Como cada campo aparece no visor quando falta ("Falta informar: PRNT do calcário"). */
export const ROTULO_CAMPO: Record<CampoNumerico, string> = {
  calcium: 'cálcio (Ca)',
  magnesium: 'magnésio (Mg)',
  potassium: 'potássio (K)',
  sodium: 'sódio (Na)',
  aluminum: 'alumínio (Al)',
  potentialAcidity: 'acidez potencial (H+Al)',
  targetBaseSaturation: 'saturação desejada (V2)',
  limestonePrnt: 'PRNT do calcário',
  incorporationDepthCm: 'profundidade de incorporação (PF)',
  coveredSurfacePercent: 'superfície coberta (SC)',
  areaHectares: 'área',
  smpIndex: 'índice SMP',
  clayContent: 'teor de argila',
  subsurfaceAluminumSaturation: 'saturação por alumínio em 20–40 cm',
  subsurfaceCalcium: 'cálcio em 20–40 cm',
  remainingPhosphorus: 'P-remanescente (ou a argila de 0–20 cm)',
  limingClayContent: 'argila de 0–20 cm',
  maxAluminumSaturation: 'saturação por Al tolerada (mt)',
  requiredCalciumMagnesium: 'Ca+Mg exigido (X)',
  organicMatter: 'matéria orgânica (MO)',
  limestonePrice: 'preço do calcário',
  limestoneFreight: 'frete do calcário',
  gypsumPrice: 'preço do gesso',
  gypsumFreight: 'frete do gesso',
}

/**
 * Estado inicial. Só nasce preenchido o que não depende do laudo nem do calcário:
 * a área do cadastro do talhão e a aplicação de referência dos manuais (0–20 cm,
 * área total). PRNT, V2, teores, SMP e argila começam em branco — um número
 * pré-preenchido que o agrônomo esquece de trocar erra a dose.
 */
export function entradasIniciais(
  areaTalhao: number | null | undefined,
  gessoDaRegiao?: MetodoGesso | null,
): EntradasCalculadora {
  const vazio = Object.fromEntries(
    CAMPOS_NUMERICOS.map((campo) => [campo, '']),
  ) as Record<CampoNumerico, string>
  return {
    ...vazio,
    areaHectares: areaTalhao == null ? '' : String(areaTalhao).replace('.', ','),
    incorporationDepthCm: '20',
    coveredSurfacePercent: '100',
    unit: 'CMOLC_DM3',
    targetPh: 'PH_6_0',
    clayUnit: 'PERCENT',
    cropCycleType: 'ANNUAL',
    calciumUnit: 'CMOLC_DM3',
    limingClayUnit: 'PERCENT',
    limingCrop: '',
    gypsumMethod: gessoDaRegiao ?? 'GYPSUM_CLAY_CONTENT',
    gypsumCrop: '',
  }
}

/**
 * O que a calculadora consegue fazer com o que foi digitado: a entrada pronta
 * para o backend, ou o que falta (pendências, sem marcar erro em quem ainda não
 * digitou) e o que está errado (erros por campo).
 */
export interface Montagem<T> {
  readonly entrada: T | null
  readonly pendencias: readonly CampoNumerico[]
  readonly erros: Readonly<Partial<Record<CampoNumerico, string>>>
}

const FORMATO_INVALIDO = 'Use só números, com vírgula nos decimais'

/**
 * Lê os campos do método e valida com o schema do método — a mesma regra de
 * limites que espelha a Bean Validation do backend, sem uma segunda cópia aqui.
 */
function montar<S extends z.ZodTypeAny, T>(
  entradas: EntradasCalculadora,
  campos: readonly CampoNumerico[],
  obrigatorios: readonly CampoNumerico[],
  schema: S,
  escolhas: Record<string, unknown>,
  construir: (dados: z.infer<S>) => T,
): Montagem<T> {
  const pendencias: CampoNumerico[] = []
  const erros: Partial<Record<CampoNumerico, string>> = {}
  const valores: Record<string, unknown> = { ...escolhas }

  for (const campo of campos) {
    const lido = lerDecimal(entradas[campo])
    if (lido.tipo === 'vazio') {
      if (obrigatorios.includes(campo)) pendencias.push(campo)
    } else if (lido.tipo === 'invalido') {
      erros[campo] = FORMATO_INVALIDO
    } else {
      valores[campo] = lido.valor
    }
  }

  const validacao = schema.safeParse(valores)
  if (!validacao.success) {
    for (const problema of validacao.error.issues) {
      const campo = problema.path[0] as CampoNumerico
      if (!pendencias.includes(campo) && !erros[campo]) erros[campo] = problema.message
    }
  }

  const pronta =
    validacao.success && pendencias.length === 0 && Object.keys(erros).length === 0
  return { entrada: pronta ? construir(validacao.data) : null, pendencias, erros }
}

const CAMPOS_AMOSTRA = [
  'calcium',
  'magnesium',
  'potassium',
  'sodium',
  'aluminum',
  'potentialAcidity',
] as const satisfies readonly CampoNumerico[]

const OBRIGATORIOS_AMOSTRA = [
  'calcium',
  'magnesium',
  'potassium',
  'potentialAcidity',
] as const satisfies readonly CampoNumerico[]

const CAMPOS_CALCARIO = [
  'limestonePrnt',
  'incorporationDepthCm',
  'coveredSurfacePercent',
  'areaHectares',
  'limestonePrice',
  'limestoneFreight',
] as const satisfies readonly CampoNumerico[]

const OBRIGATORIOS_CALCARIO = [
  'limestonePrnt',
  'incorporationDepthCm',
  'coveredSurfacePercent',
] as const satisfies readonly CampoNumerico[]

/** Preço do corretivo (CALC-10): ausente sem preço; frete sozinho é barrado em exigirPrecoComFrete. */
function precoDe(
  preco: number | undefined,
  frete: number | undefined,
): PrecoProduto | undefined {
  return preco === undefined
    ? undefined
    : { pricePerTon: preco, freightPerTon: frete ?? null }
}

/** Frete sem preço não tem custo a calcular: marca o preço e segura o pedido. */
function exigirPrecoComFrete<T>(
  montagem: Montagem<T>,
  entradas: EntradasCalculadora,
  preco: CampoNumerico,
  frete: CampoNumerico,
): Montagem<T> {
  const semPreco = lerDecimal(entradas[preco]).tipo === 'vazio'
  const comFrete = lerDecimal(entradas[frete]).tipo !== 'vazio'
  if (!semPreco || !comFrete || montagem.erros[preco]) return montagem
  return {
    entrada: null,
    pendencias: montagem.pendencias,
    erros: { ...montagem.erros, [preco]: 'Informe o preço junto com o frete' },
  }
}

type DadosAmostra = z.infer<typeof amostraSchema>

/** Em branco é null, nunca zero: sem Al o backend não calcula m%, em vez de fingir 0%. */
function amostraDe(dados: DadosAmostra): AmostraSolo {
  return {
    calcium: dados.calcium,
    magnesium: dados.magnesium,
    potassium: dados.potassium,
    sodium: dados.sodium ?? null,
    aluminum: dados.aluminum ?? null,
    potentialAcidity: dados.potentialAcidity,
    unit: dados.unit,
  }
}

/** Índices e balanço de cátions leem a mesma amostra. */
export function montarAmostra(entradas: EntradasCalculadora): Montagem<AmostraSolo> {
  return montar(
    entradas,
    CAMPOS_AMOSTRA,
    OBRIGATORIOS_AMOSTRA,
    amostraSchema,
    { unit: entradas.unit },
    amostraDe,
  )
}

export function montarCalagem(
  entradas: EntradasCalculadora,
  uf: string | null | undefined,
): Montagem<EntradaCalagem> {
  return exigirPrecoComFrete(
    montar(
      entradas,
      [...CAMPOS_AMOSTRA, 'targetBaseSaturation', ...CAMPOS_CALCARIO],
      [...OBRIGATORIOS_AMOSTRA, 'targetBaseSaturation', ...OBRIGATORIOS_CALCARIO],
      calagemSchema,
      { unit: entradas.unit },
      (dados) => ({
        sample: amostraDe(dados),
        targetBaseSaturation: dados.targetBaseSaturation,
        limestonePrnt: dados.limestonePrnt,
        areaHectares: dados.areaHectares ?? null,
        application: {
          incorporationDepthCm: dados.incorporationDepthCm,
          coveredSurfacePercent: dados.coveredSurfacePercent,
        },
        stateUf: uf ?? undefined,
        price: precoDe(dados.limestonePrice, dados.limestoneFreight),
      }),
    ),
    entradas,
    'limestonePrice',
    'limestoneFreight',
  )
}

/**
 * Calagem pela neutralização do Al e elevação de Ca+Mg (5ª Aproximação). Exige o
 * Al trocável separado e o P-remanescente ou a argila de 0–20 cm para o Y; mt e X
 * vêm da cultura do Quadro 8.1 (preenchidos ao escolhê-la) ou do agrônomo.
 */
export function montarCalagemMg(
  entradas: EntradasCalculadora,
  uf: string | null | undefined,
): Montagem<EntradaCalagemMg> {
  const semY =
    lerDecimal(entradas.remainingPhosphorus).tipo === 'vazio' &&
    lerDecimal(entradas.limingClayContent).tipo === 'vazio'
  return exigirPrecoComFrete(
    montar(
      entradas,
      [
        ...CAMPOS_AMOSTRA,
        'remainingPhosphorus',
        'limingClayContent',
        'maxAluminumSaturation',
        'requiredCalciumMagnesium',
        ...CAMPOS_CALCARIO,
      ],
      [
        ...OBRIGATORIOS_AMOSTRA,
        'aluminum',
        ...(semY ? (['remainingPhosphorus'] as const) : []),
        'maxAluminumSaturation',
        'requiredCalciumMagnesium',
        ...OBRIGATORIOS_CALCARIO,
      ],
      calagemMgSchema,
      { unit: entradas.unit, limingClayUnit: entradas.limingClayUnit },
      (dados) => ({
        sample: amostraDe(dados),
        remainingPhosphorus: dados.remainingPhosphorus ?? null,
        clayContent: dados.limingClayContent ?? null,
        clayUnit: dados.limingClayUnit,
        maxAluminumSaturation: dados.maxAluminumSaturation,
        requiredCalciumMagnesium: dados.requiredCalciumMagnesium,
        limestonePrnt: dados.limestonePrnt,
        areaHectares: dados.areaHectares ?? null,
        application: {
          incorporationDepthCm: dados.incorporationDepthCm,
          coveredSurfacePercent: dados.coveredSurfacePercent,
        },
        crop: entradas.limingCrop || null,
        stateUf: uf ?? undefined,
        price: precoDe(dados.limestonePrice, dados.limestoneFreight),
      }),
    ),
    entradas,
    'limestonePrice',
    'limestoneFreight',
  )
}

export function montarCalagemSmp(
  entradas: EntradasCalculadora,
  uf: string | null | undefined,
): Montagem<CalagemSmpRequest> {
  return exigirPrecoComFrete(
    montar(
      entradas,
      ['smpIndex', 'organicMatter', 'aluminum', ...CAMPOS_CALCARIO],
      ['smpIndex', ...OBRIGATORIOS_CALCARIO],
      calagemSmpSchema,
      { targetPh: entradas.targetPh },
      (dados) => ({
        smpIndex: dados.smpIndex,
        targetPh: dados.targetPh,
        limestonePrnt: dados.limestonePrnt,
        areaHectares: dados.areaHectares ?? undefined,
        application: {
          incorporationDepthCm: dados.incorporationDepthCm,
          coveredSurfacePercent: dados.coveredSurfacePercent,
        },
        stateUf: uf ?? undefined,
        price: precoDe(dados.limestonePrice, dados.limestoneFreight),
        organicMatterPercent: dados.organicMatter ?? null,
        aluminum: dados.aluminum ?? null,
        aluminumUnit: entradas.unit,
      }),
    ),
    entradas,
    'limestonePrice',
    'limestoneFreight',
  )
}

export function montarGessagem(
  entradas: EntradasCalculadora,
  uf: string | null | undefined,
): Montagem<EntradaGessagem> {
  return exigirPrecoComFrete(
    montar(
      entradas,
      [
        'clayContent',
        'subsurfaceAluminumSaturation',
        'subsurfaceCalcium',
        'areaHectares',
        'gypsumPrice',
        'gypsumFreight',
      ],
      ['clayContent'],
      gessagemSchema,
      {
        clayUnit: entradas.clayUnit,
        cropCycleType: entradas.cropCycleType,
        calciumUnit: entradas.calciumUnit,
      },
      (dados) => ({
        clayContent: dados.clayContent,
        clayUnit: dados.clayUnit,
        cropCycleType: dados.cropCycleType,
        subsurfaceAluminumSaturation: dados.subsurfaceAluminumSaturation ?? null,
        subsurfaceCalcium: dados.subsurfaceCalcium ?? null,
        calciumUnit: dados.calciumUnit,
        areaHectares: dados.areaHectares ?? null,
        stateUf: uf ?? undefined,
        price: precoDe(dados.gypsumPrice, dados.gypsumFreight),
      }),
    ),
    entradas,
    'gypsumPrice',
    'gypsumFreight',
  )
}

/** Gesso pelo Boletim 100: os campos do gesso da CT 32 menos o ciclo, mais a cultura. */
export function montarGessagemBoletim100(
  entradas: EntradasCalculadora,
  uf: string | null | undefined,
): Montagem<EntradaGessagemBoletim100> {
  return exigirPrecoComFrete(
    montar(
      entradas,
      [
        'clayContent',
        'subsurfaceAluminumSaturation',
        'subsurfaceCalcium',
        'areaHectares',
        'gypsumPrice',
        'gypsumFreight',
      ],
      ['clayContent'],
      gessagemBoletim100Schema,
      { clayUnit: entradas.clayUnit, calciumUnit: entradas.calciumUnit },
      (dados) => ({
        clayContent: dados.clayContent,
        clayUnit: dados.clayUnit,
        crop: entradas.gypsumCrop || null,
        subsurfaceAluminumSaturation: dados.subsurfaceAluminumSaturation ?? null,
        subsurfaceCalcium: dados.subsurfaceCalcium ?? null,
        calciumUnit: dados.calciumUnit,
        areaHectares: dados.areaHectares ?? null,
        stateUf: uf ?? undefined,
        price: precoDe(dados.gypsumPrice, dados.gypsumFreight),
      }),
    ),
    entradas,
    'gypsumPrice',
    'gypsumFreight',
  )
}
