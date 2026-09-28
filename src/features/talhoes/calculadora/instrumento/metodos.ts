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
  { id: 'gessagem', rotulo: 'Gesso', descricao: 'Pelo teor de argila' },
] as const

export type MetodoId = (typeof METODOS)[number]['id']

/**
 * Tecla do método de calagem que o manual da região indica. A regra UF → método
 * mora no backend (SoilRegion, via /agro-calculations/regions/{uf}); aqui só se
 * traduz o código do método para a tecla.
 */
export function teclaDoMetodoDaRegiao(
  limingMethod: string | null | undefined,
): MetodoId | null {
  if (limingMethod === 'LIMING_SMP_INDEX') return 'calagem-smp'
  if (limingMethod === 'LIMING_BASE_SATURATION') return 'calagem'
  return null
}
