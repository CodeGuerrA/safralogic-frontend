import type { Talhao } from '@/api/tipos'

export const SEM_CULTURA = 'Sem cultura'

export interface AreaDeCultura {
  cultura: string
  area: number
}

/**
 * Soma a área por cultura, da maior para a menor.
 *
 * Em arquivo próprio, e não junto do gráfico, por dois motivos: é a única
 * lógica real ali (o resto é desenho), e o ResponsiveContainer do Recharts
 * mede 0×0 no jsdom — o corpo do gráfico não renderiza em teste, então
 * assertar em rótulo de eixo seria frágil. Aqui se testa direto.
 *
 * Cultura nula e cultura em branco caem no mesmo balde: para quem lê, as duas
 * significam "ninguém informou".
 */
export function agruparPorCultura(talhoes: Talhao[] | undefined): AreaDeCultura[] {
  const porCultura = new Map<string, number>()

  for (const t of talhoes ?? []) {
    const chave = t.crop?.trim() || SEM_CULTURA
    porCultura.set(chave, (porCultura.get(chave) ?? 0) + t.area)
  }

  return [...porCultura.entries()]
    .map(([cultura, area]) => ({ cultura, area }))
    .sort((a, b) => b.area - a.area)
}
