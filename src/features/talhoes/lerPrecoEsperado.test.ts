import { describe, expect, it } from 'vitest'
import { lerPrecoEsperado, textoDoPreco } from './lerPrecoEsperado'

describe('lerPrecoEsperado', () => {
  it('em branco é "sem preço": valor nulo, que apaga', () => {
    expect(lerPrecoEsperado('   ')).toEqual({ tipo: 'valor', valor: null })
  })
  it('lê como se escreve no Brasil', () => {
    expect(lerPrecoEsperado('120,50')).toEqual({ tipo: 'valor', valor: 120.5 })
    expect(lerPrecoEsperado('1.234,50')).toEqual({ tipo: 'valor', valor: 1234.5 })
  })
  it('zero, negativo e texto são recusados com a mensagem do campo', () => {
    for (const texto of ['0', '0,00', '-5', 'abc']) {
      expect(lerPrecoEsperado(texto)).toEqual({
        tipo: 'erro',
        mensagem: 'Digite um preço maior que zero, ou deixe em branco para apagar.',
      })
    }
  })
  it('recusa o que passa do limite do servidor (2 casas, 8 dígitos inteiros)', () => {
    expect(lerPrecoEsperado('120,555')).toEqual({
      tipo: 'erro',
      mensagem: 'Use até 2 casas depois da vírgula.',
    })
    expect(lerPrecoEsperado('123456789')).toEqual({
      tipo: 'erro',
      mensagem: 'Use até 8 dígitos antes da vírgula.',
    })
  })
})

describe('textoDoPreco', () => {
  it('volta para o campo com vírgula e sem milhar, que o campo lê como ponto de milhar', () => {
    expect(textoDoPreco(1234.5)).toBe('1234,50')
    expect(textoDoPreco(null)).toBe('')
    expect(textoDoPreco(undefined)).toBe('')
  })
})
