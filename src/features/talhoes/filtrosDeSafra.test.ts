import { describe, expect, it } from 'vitest'
import type { Ciclo } from '@/api/tipos'
import { ORDENACOES_DE_SAFRA, filtroDeCultura } from './filtrosDeSafra'

const safra = (culture: string, startDate: string) => ({ culture, startDate }) as Ciclo

describe('filtrosDeSafra', () => {
  it('a cultura oferece só as que existem, sem repetir nem espaço sobrando, em ordem alfabética', () => {
    const filtro = filtroDeCultura([safra('Soja ', '2025-10-01'), safra('Milho', '2026-02-01'), safra('Soja', '2024-10-01')])
    expect(filtro.opcoes).toEqual([
      { valor: 'Milho', rotulo: 'Milho' },
      { valor: 'Soja', rotulo: 'Soja' },
    ])
    expect(filtro.valorDe?.(safra('Soja ', '2025-10-01'))).toBe('Soja')
  })

  it('"Mais recente" põe a safra que começou depois primeiro', () => {
    const recente = ORDENACOES_DE_SAFRA.find((o) => o.valor === 'recente')!
    const ordenadas = [safra('Soja', '2024-10-01'), safra('Milho', '2026-02-01')].sort(recente.comparar)
    expect(ordenadas.map((s) => s.startDate)).toEqual(['2026-02-01', '2024-10-01'])
  })
})
