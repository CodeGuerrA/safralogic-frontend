import type { UnidadeCation } from '@/api/tipos'

/**
 * A unidade própria do potássio, num lugar só. O laudo do Cerrado traz o K em mg/dm³
 * enquanto Ca, Mg e Al vêm em cmolc/dm³; o front NUNCA converte (o 391 mg/dm³ vai como
 * 391): quem converte é o backend, a fonte única da regra.
 *
 * Contrato do backend: campo opcional `potassiumUnit` dentro de `sample`, com `MG_DM3`,
 * `CMOLC_DM3` ou `MMOLC_DM3`; ausente vale a `unit` dos outros teores. K acima de 3 cmolc/dm³
 * (1.173 mg/dm³) volta 400 com `code` `agro-calculation.out-of-range`.
 */
export type UnidadeDoPotassio = 'IGUAL_AOS_TEORES' | 'MG_DM3'

export const POTASSIO_EM_MG_DM3 = 'MG_DM3' as const

/** Código do erro 400 quando o K passa do limite do backend (3 cmolc/dm³, ou 1.173 mg/dm³). */
export const CODIGO_DO_K_FORA_DA_FAIXA = 'agro-calculation.out-of-range'

/** O pedaço do pedido que carrega a unidade do K; vazio quando segue a unidade dos teores. */
export function campoDaUnidadeDoPotassio(
  unidade: UnidadeDoPotassio,
): { potassiumUnit?: typeof POTASSIO_EM_MG_DM3 } {
  return unidade === 'MG_DM3' ? { potassiumUnit: POTASSIO_EM_MG_DM3 } : {}
}

/** Rótulo de cada opção do seletor: o K pode ter a unidade dos teores ou mg/dm³. */
export function opcoesDaUnidadeDoPotassio(unidadeDosTeores: string) {
  return [
    { valor: 'IGUAL_AOS_TEORES' as const, rotulo: unidadeDosTeores },
    { valor: 'MG_DM3' as const, rotulo: 'mg/dm³' },
  ]
}

/** A unidade que o laudo escolhido entrega: sempre a dos teores (o backend já converteu). */
export const UNIDADE_DO_K_DO_LAUDO: UnidadeDoPotassio = 'IGUAL_AOS_TEORES'

export type { UnidadeCation }
