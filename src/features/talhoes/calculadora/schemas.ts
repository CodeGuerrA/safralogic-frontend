import { z } from 'zod'

/*
 * Regras de entrada da calculadora. Teor negativo não existe em análise de
 * solo, e campo vazio em opcional vira `undefined` (o backend distingue
 * "não informado" de zero: sem alumínio ele não calcula m%, em vez de fingir
 * saturação zero).
 */

const vazioParaIndefinido = (valor: unknown) =>
  valor === '' || valor === null || valor === undefined ? undefined : valor

/** "o cálcio" vira "O cálcio" no início da mensagem. */
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Concorda com o artigo do campo: "O cálcio … negativo", "A acidez … negativa". */
const naoNegativo = (campo: string) =>
  `${maiuscula(campo)} não pode ser ${campo.startsWith('a ') ? 'negativa' : 'negativo'}`

const teorObrigatorio = (campo: string) =>
  z.coerce.number({ invalid_type_error: `Informe ${campo}` }).min(0, naoNegativo(campo))

const teorOpcional = (campo: string) =>
  z.preprocess(
    vazioParaIndefinido,
    z.coerce
      .number({ invalid_type_error: `Informe ${campo} em número` })
      .min(0, naoNegativo(campo))
      .optional(),
  )

const areaOpcional = z.preprocess(
  vazioParaIndefinido,
  z.coerce
    .number({ invalid_type_error: 'Informe a área em número' })
    .gt(0, 'A área deve ser maior que zero')
    .optional(),
)

const unidadeCation = z.enum(['CMOLC_DM3', 'MMOLC_DM3'])

export const amostraSchema = z.object({
  calcium: teorObrigatorio('o cálcio'),
  magnesium: teorObrigatorio('o magnésio'),
  potassium: teorObrigatorio('o potássio'),
  sodium: teorOpcional('o sódio'),
  aluminum: teorOpcional('o alumínio'),
  potentialAcidity: teorObrigatorio('a acidez potencial (H+Al)'),
  unit: unidadeCation,
})

// Sem valor padrão: o PRNT é garantia do calcário comprado (rótulo ou nota),
// e um número pré-preenchido que o agrônomo esquece de trocar erra a dose.
const prntDoCalcario = z.preprocess(
  vazioParaIndefinido,
  z.coerce
    .number({ invalid_type_error: 'Informe o PRNT do calcário' })
    .gt(0, 'O PRNT deve ser maior que zero')
    .max(200, 'O PRNT deve ser no máximo 200'),
)

/**
 * Como o calcário será aplicado (CALC-04), com os limites do LimeApplicationRequest:
 * 5 a 40 cm de incorporação e 1 a 100% da superfície coberta.
 */
/**
 * Preço e frete do corretivo (CALC-10), opcionais e sem valor padrão, com os limites
 * do ProductPriceRequest: preço maior que zero, frete de zero para cima.
 */
const precoOpcional = z.preprocess(
  vazioParaIndefinido,
  z.coerce
    .number({ invalid_type_error: 'Informe o preço em número' })
    .gt(0, 'O preço deve ser maior que zero')
    .optional(),
)
const freteOpcional = z.preprocess(
  vazioParaIndefinido,
  z.coerce
    .number({ invalid_type_error: 'Informe o frete em número' })
    .min(0, 'O frete não pode ser negativo')
    .optional(),
)
const precoDoCalcario = { limestonePrice: precoOpcional, limestoneFreight: freteOpcional }

const aplicacaoDoCalcario = {
  incorporationDepthCm: z.coerce
    .number({ invalid_type_error: 'Informe a profundidade de incorporação' })
    .min(5, 'A profundidade de incorporação deve estar entre 5 e 40 cm')
    .max(40, 'A profundidade de incorporação deve estar entre 5 e 40 cm'),
  coveredSurfacePercent: z.coerce
    .number({ invalid_type_error: 'Informe a superfície coberta' })
    .min(1, 'A superfície coberta deve estar entre 1 e 100%')
    .max(100, 'A superfície coberta deve estar entre 1 e 100%'),
}

export const calagemSchema = amostraSchema.extend({
  targetBaseSaturation: z.coerce
    .number({ invalid_type_error: 'Informe a saturação desejada' })
    .min(0, 'A saturação desejada vai de 0 a 100')
    .max(100, 'A saturação desejada vai de 0 a 100'),
  limestonePrnt: prntDoCalcario,
  areaHectares: areaOpcional,
  ...aplicacaoDoCalcario,
  ...precoDoCalcario,
})

/** Mesmos limites do SmpLimingRequest; a Tabela 5.2 cobre de 4,4 ou menos até 7,1. */
export const calagemSmpSchema = z.object({
  smpIndex: z.coerce
    .number({ invalid_type_error: 'Informe o índice SMP do laudo' })
    .min(3, 'Índice SMP fora da faixa possível (3,0 a 8,0)')
    .max(8, 'Índice SMP fora da faixa possível (3,0 a 8,0)'),
  targetPh: z.enum(['PH_5_5', 'PH_6_0', 'PH_6_5']),
  limestonePrnt: prntDoCalcario,
  areaHectares: areaOpcional,
  ...aplicacaoDoCalcario,
  ...precoDoCalcario,
  // Solo pouco tamponado (manual RS/SC, item 5.2.1): MO em % e o Al da amostra, opcionais.
  organicMatter: z.preprocess(
    vazioParaIndefinido,
    z.coerce
      .number({ invalid_type_error: 'Informe a matéria orgânica em número' })
      .min(0, 'A matéria orgânica vai de 0 a 100%')
      .max(100, 'A matéria orgânica vai de 0 a 100%')
      .optional(),
  ),
  aluminum: teorOpcional('o alumínio'),
})

/**
 * Calagem pela neutralização do Al e elevação de Ca+Mg (5ª Aproximação), com os
 * limites do AluminumCalciumMagnesiumLimingRequest: P-rem de 0 a 60 mg/L (o
 * quadro de Y do manual), mt de 0 a 100% e X até 5 cmolc/dm³. A argila vai na
 * unidade do laudo; o limite de 100% é conferido no backend, depois da conversão.
 */
export const calagemMgSchema = amostraSchema.extend({
  remainingPhosphorus: z.preprocess(
    vazioParaIndefinido,
    z.coerce
      .number({ invalid_type_error: 'Informe o P-remanescente em número' })
      .min(0, 'O P-remanescente vai de 0 a 60 mg/L')
      .max(60, 'O P-remanescente vai de 0 a 60 mg/L')
      .optional(),
  ),
  limingClayContent: teorOpcional('o teor de argila'),
  limingClayUnit: z.enum(['PERCENT', 'G_KG']),
  maxAluminumSaturation: z.coerce
    .number({ invalid_type_error: 'Informe o mt da cultura' })
    .min(0, 'O mt vai de 0 a 100%')
    .max(100, 'O mt vai de 0 a 100%'),
  requiredCalciumMagnesium: z.coerce
    .number({ invalid_type_error: 'Informe o X da cultura' })
    .gt(0, 'O X deve ser maior que zero')
    .max(5, 'O X vai até 5 cmolc/dm³'),
  limestonePrnt: prntDoCalcario,
  areaHectares: areaOpcional,
  ...aplicacaoDoCalcario,
  ...precoDoCalcario,
})

export const gessagemSchema = z.object({
  clayContent: teorObrigatorio('o teor de argila'),
  clayUnit: z.enum(['PERCENT', 'G_KG']),
  cropCycleType: z.enum(['ANNUAL', 'PERENNIAL']),
  subsurfaceAluminumSaturation: z.preprocess(
    vazioParaIndefinido,
    z.coerce
      .number({ invalid_type_error: 'Informe a saturação por alumínio em número' })
      .min(0, 'A saturação por alumínio vai de 0 a 100')
      .max(100, 'A saturação por alumínio vai de 0 a 100')
      .optional(),
  ),
  subsurfaceCalcium: teorOpcional('o cálcio da subsuperfície'),
  calciumUnit: unidadeCation,
  areaHectares: areaOpcional,
  gypsumPrice: precoOpcional,
  gypsumFreight: freteOpcional,
})

/** Boletim 100: os mesmos dados da CT 32, sem o ciclo; a cultura só muda o limite de Al. */
export const gessagemBoletim100Schema = gessagemSchema.omit({ cropCycleType: true })
