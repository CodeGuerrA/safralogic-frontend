import type { RegiaoManual } from '@/api/tipos'

/**
 * Os métodos do instrumento, na ordem das teclas: primeiro o diagnóstico da
 * amostra (índices e balanço), depois a correção (calagem pelos dois métodos e
 * gesso). Fonte única para teclas, painéis e testes.
 */
export const METODOS = [
  { id: 'indices', rotulo: 'Índices', descricao: 'SB, CTC, V%, m% e PST' },
  { id: 'balanco', rotulo: 'Balanço', descricao: 'Relações e participação na CTC' },
  { id: 'calagem', rotulo: 'Calagem V%', descricao: 'Saturação por bases' },
  { id: 'calagem-smp', rotulo: 'Calagem SMP', descricao: 'Índice SMP (RS e SC)' },
  { id: 'calagem-mg', rotulo: 'Calagem Al/Ca+Mg', descricao: '5ª Aproximação (MG)' },
  { id: 'gessagem', rotulo: 'Gesso', descricao: 'Pelo teor de argila' },
] as const

export type MetodoId = (typeof METODOS)[number]['id']

const TECLA_DO_METODO: Record<string, MetodoId> = {
  LIMING_BASE_SATURATION: 'calagem',
  LIMING_SMP_INDEX: 'calagem-smp',
  LIMING_ALUMINUM_CALCIUM_MAGNESIUM: 'calagem-mg',
}

/** A lista de métodos aceitos, se vier; senão o método padrão da região; senão nenhum. */
function metodosAceitos(
  regiao: Pick<RegiaoManual, 'limingMethod' | 'acceptedLimingMethods'> | null | undefined,
) {
  if (regiao?.acceptedLimingMethods?.length) return regiao.acceptedLimingMethods
  return regiao?.limingMethod ? [regiao.limingMethod] : []
}

/**
 * Teclas dos métodos de calagem que o manual da região indica, o padrão primeiro
 * (MG indica dois). A regra UF → métodos mora no backend (SoilRegion, via
 * /agro-calculations/regions/{uf}); aqui só se traduz o código para a tecla.
 */
export function teclasDaRegiao(
  regiao: Pick<RegiaoManual, 'limingMethod' | 'acceptedLimingMethods'> | null | undefined,
): MetodoId[] {
  return metodosAceitos(regiao)
    .map((codigo) => TECLA_DO_METODO[codigo])
    .filter((tecla) => !!tecla)
}

/** Os três métodos de calagem, na ordem do controle segmentado. */
export const METODOS_DE_CALAGEM = ['calagem', 'calagem-smp', 'calagem-mg'] as const satisfies readonly MetodoId[]

export type MetodoDeCalagem = (typeof METODOS_DE_CALAGEM)[number]

export function ehCalagem(metodo: MetodoId): metodo is MetodoDeCalagem {
  return (METODOS_DE_CALAGEM as readonly MetodoId[]).includes(metodo)
}

/** Rótulo curto de cada método dentro do controle segmentado da calagem. */
export const ROTULO_DA_CALAGEM: Record<MetodoDeCalagem, string> = {
  calagem: 'Saturação V%',
  'calagem-smp': 'Índice SMP',
  'calagem-mg': 'Al e Ca+Mg',
}

/** Descrição curta de cada método, usada no nome do resultado quando o backend ainda não respondeu. */
export function descricaoDoMetodo(metodo: MetodoId): string {
  const encontrado = METODOS.find((m) => m.id === metodo)!
  return `${encontrado.rotulo}: ${encontrado.descricao}`
}
