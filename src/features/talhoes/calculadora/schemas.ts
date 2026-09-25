import { z } from 'zod'

/*
 * Regras de entrada da calculadora. Teor negativo não existe em análise de
 * solo, e campo vazio em opcional vira `undefined` (o backend distingue
 * "não informado" de zero: sem alumínio ele não calcula m%, em vez de fingir
 * saturação zero).
 */

const vazioParaIndefinido = (valor: unknown) =>
  valor === '' || valor === null || valor === undefined ? undefined : valor

const teorObrigatorio = (campo: string) =>
  z.coerce
    .number({ invalid_type_error: `Informe ${campo}` })
    .min(0, `${campo} não pode ser negativo`)

const teorOpcional = (campo: string) =>
  z.preprocess(
    vazioParaIndefinido,
    z.coerce
      .number({ invalid_type_error: `Informe ${campo} em número` })
      .min(0, `${campo} não pode ser negativo`)
      .optional(),
  )

const areaOpcional = z.preprocess(
  vazioParaIndefinido,
  z.coerce
    .number({ invalid_type_error: 'Informe a área em número' })
    .gt(0, 'A área deve ser maior que zero')
    .optional(),
)

export const unidadeCation = z.enum(['CMOLC_DM3', 'MMOLC_DM3'])

export const amostraSchema = z.object({
  calcium: teorObrigatorio('o cálcio'),
  magnesium: teorObrigatorio('o magnésio'),
  potassium: teorObrigatorio('o potássio'),
  sodium: teorOpcional('o sódio'),
  aluminum: teorOpcional('o alumínio'),
  potentialAcidity: teorObrigatorio('a acidez potencial (H+Al)'),
  unit: unidadeCation,
})

export const calagemSchema = amostraSchema.extend({
  targetBaseSaturation: z.coerce
    .number({ invalid_type_error: 'Informe a saturação desejada' })
    .min(0, 'A saturação desejada vai de 0 a 100')
    .max(100, 'A saturação desejada vai de 0 a 100'),
  // Sem valor padrão: o PRNT é garantia do calcário comprado (rótulo ou nota),
  // e um número pré-preenchido que o agrônomo esquece de trocar erra a dose.
  limestonePrnt: z.preprocess(
    vazioParaIndefinido,
    z.coerce
      .number({ invalid_type_error: 'Informe o PRNT do calcário' })
      .gt(0, 'O PRNT deve ser maior que zero')
      .max(200, 'O PRNT deve ser no máximo 200'),
  ),
  areaHectares: areaOpcional,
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
})

export type AmostraFormData = z.infer<typeof amostraSchema>
export type CalagemFormData = z.infer<typeof calagemSchema>
export type GessagemFormData = z.infer<typeof gessagemSchema>

export const AMOSTRA_PADRAO: AmostraFormData = {
  calcium: 0,
  magnesium: 0,
  potassium: 0,
  sodium: undefined,
  aluminum: undefined,
  potentialAcidity: 0,
  unit: 'CMOLC_DM3',
}

/** O que o backend recebe como amostra, independente da aba de origem. */
export function paraAmostraApi(valores: AmostraFormData) {
  return {
    calcium: valores.calcium,
    magnesium: valores.magnesium,
    potassium: valores.potassium,
    sodium: valores.sodium ?? null,
    aluminum: valores.aluminum ?? null,
    potentialAcidity: valores.potentialAcidity,
    unit: valores.unit,
  }
}
