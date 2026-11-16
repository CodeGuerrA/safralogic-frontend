/**
 * Os nomes que a ficha do talhão escreve, numa fonte só: a ficha pronta (TopoDoTalhao e
 * TalhaoDetalhePage) e o esqueleto dela (EsqueletoDoTalhao) leem daqui, para o carregando
 * nunca ter rótulo diferente do definitivo.
 */
export const ROTULOS_DO_RESUMO = {
  area: 'Área',
  cultura: 'Cultura',
  solo: 'Solo',
  fazenda: 'Fazenda',
  safraAtual: 'Safra atual',
  operacoes: 'Operações',
  operacoesDaSafra: 'Operações da safra',
} as const

/** Os rótulos que o resumo sempre mostra, na ordem da ficha. */
export const ORDEM_DO_RESUMO = [
  ROTULOS_DO_RESUMO.area,
  ROTULOS_DO_RESUMO.cultura,
  ROTULOS_DO_RESUMO.solo,
  ROTULOS_DO_RESUMO.fazenda,
  ROTULOS_DO_RESUMO.safraAtual,
  ROTULOS_DO_RESUMO.operacoes,
] as const

export const ABAS_DO_TALHAO = [
  { valor: 'operacoes', nome: 'Operações' },
  { valor: 'visitas', nome: 'Visitas' },
  { valor: 'laudos', nome: 'Laudos e cálculo' },
  { valor: 'safras', nome: 'Safras' },
  { valor: 'vigor', nome: 'Vigor' },
] as const

export type AbaDoTalhao = (typeof ABAS_DO_TALHAO)[number]['valor']
