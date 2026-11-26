import { describe, expect, it } from 'vitest'
import { tituloDaCalculadora } from './tituloDaCalculadora'

describe('tituloDaCalculadora', () => {
  it('não repete "talhão" quando a identificação já começa assim', () => {
    expect(tituloDaCalculadora('Talhão 12')).toBe('Calculadora do Talhão 12')
    expect(tituloDaCalculadora('talhão norte')).toBe('Calculadora do talhão norte')
  })

  it('acrescenta "talhão" quando a identificação é outra', () => {
    expect(tituloDaCalculadora('Gleba Norte 3A')).toBe('Calculadora do talhão Gleba Norte 3A')
  })

  it('sem identificação, fica o título genérico', () => {
    expect(tituloDaCalculadora(undefined)).toBe('Calculadora do talhão')
  })
})
