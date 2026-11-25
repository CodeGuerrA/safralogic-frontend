import { describe, expect, it } from 'vitest'
import { textoDoNo } from './textoDoNo'

describe('textoDoNo', () => {
  it('junta o texto de strings, números e elementos aninhados', () => {
    const no = ['Área de ', <strong key="a">120,5</strong>, ' ', 3, <em key="b">ha<span>!</span></em>]
    expect(textoDoNo(no)).toBe('Área de 120,5 3ha!')
  })

  it('ignora o que não é texto', () => {
    expect(textoDoNo([null, undefined, false, true])).toBe('')
  })
})
