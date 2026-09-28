import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import { HistoricoCalculos } from './HistoricoCalculos'

const REGISTRO_BALANCO = {
  id: 5,
  fieldId: 7,
  cycleId: null,
  method: 'CATION_BALANCE',
  methodName: 'Balanço de cátions',
  formula: 'Ca/Mg | Ca/K | Mg/K | (Ca+Mg)/K',
  source: 'LOPES & GUILHERME. ANDA, 2004. (Boletim Técnico, 2).',
  input: { calcium: 0.4, magnesium: 0.1, potassium: 0.05 },
  result: {
    calciumMagnesiumRatio: { value: 4.0, interpretation: 'ADEQUATE' },
    calciumSaturation: { value: 7.0, interpretation: 'BELOW_RANGE' },
  },
  createdBy: 'user-1',
  createdAt: '2026-09-18T09:29:02',
}

describe('HistoricoCalculos', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resume o balanco de cations pela relacao Ca/Mg', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify([REGISTRO_BALANCO]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    renderComProviders(<HistoricoCalculos talhaoId={7} />)

    expect(await screen.findByText('Balanço de cátions')).toBeInTheDocument()
    expect(screen.getByText('4,0')).toBeInTheDocument()
    expect(screen.getByText(/relação Ca\/Mg/)).toBeInTheDocument()
  })
})
