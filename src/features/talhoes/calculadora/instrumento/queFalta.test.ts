import { describe, expect, it } from 'vitest'
import { textoDoQueFalta } from './queFalta'

describe('textoDoQueFalta', () => {
  it('varios_usaOPluralEOTotal', () => {
    expect(textoDoQueFalta(3, 7, 'teores')).toBe('Faltam 3 de 7 teores')
  })

  it('um_usaOSingular', () => {
    expect(textoDoQueFalta(1, 7, 'dados')).toBe('Falta 1 de 7 dados')
  })

  /* Total menor que o que falta é dado inconsistente: melhor omitir o total que mostrar "3 de 2". */
  it('totalMenorQueOQueFalta_omiteOTotal', () => {
    expect(textoDoQueFalta(3, 2, 'dados')).toBe('Faltam 3 dados')
    expect(textoDoQueFalta(2, 0, 'teores')).toBe('Faltam 2 teores')
  })
})
