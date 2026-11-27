import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { fraseParaLeitor, useFraseAnunciada } from './useFraseAnunciada'

describe('fraseParaLeitor', () => {
  it('juntaRotuloValorUnidadeENota', () => {
    expect(
      fraseParaLeitor({ rotulo: 'Dose', valor: '5.62', unidade: 't/ha', nota: 'Adequado' }),
    ).toBe('Dose: 5,62 t/ha. Adequado')
  })
})

/* M5: durante o recálculo o leitor de tela não ouve o mesmo valor de novo. */
describe('useFraseAnunciada', () => {
  it('desatualizado_mantemAFraseAnterior_eAtualizaQuandoOCalculoChega', () => {
    const { result, rerender } = renderHook(
      ({ frase, desatualizado }) => useFraseAnunciada(frase, desatualizado),
      { initialProps: { frase: 'Dose: 5,62 t/ha', desatualizado: false } },
    )
    expect(result.current).toBe('Dose: 5,62 t/ha')

    rerender({ frase: 'Dose: 6,10 t/ha', desatualizado: true })
    expect(result.current).toBe('Dose: 5,62 t/ha')

    rerender({ frase: 'Dose: 6,10 t/ha', desatualizado: false })
    expect(result.current).toBe('Dose: 6,10 t/ha')
  })
})
