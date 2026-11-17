import { describe, expect, it } from 'vitest'
import { descricaoDoSolo } from './descricaoDoSolo'

describe('descricaoDoSolo', () => {
  it.each([
    [1, 'Argila de 10% a 15% (0 a 50 cm)'],
    [2, 'Argila de 15% a 35% (0 a 50 cm)'],
    [3, 'Argila de 35% ou mais (0 a 50 cm)'],
    [11, 'Guarda menos água: de 0,34 a 0,46 mm por cm de solo'],
    [12, 'De 0,46 a 0,61 mm de água por cm de solo'],
    [13, 'De 0,61 a 0,80 mm de água por cm de solo'],
    [14, 'De 0,80 a 1,06 mm de água por cm de solo'],
    [15, 'De 1,06 a 1,40 mm de água por cm de solo'],
    [16, 'Guarda mais água: 1,40 mm ou mais por cm de solo'],
  ])('código %i', (codigo, texto) => {
    expect(descricaoDoSolo(codigo)).toBe(texto)
  })

  it('código desconhecido fica sem descrição', () => {
    expect(descricaoDoSolo(99)).toBeUndefined()
    expect(descricaoDoSolo(0)).toBeUndefined()
  })
})
