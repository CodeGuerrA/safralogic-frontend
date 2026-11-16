import { describe, expect, it } from 'vitest'
import { custoParaEnviar, lerCusto, textoDoCusto } from './custo'

describe('lerCusto', () => {
  it('em branco é sem custo, nunca zero', () => {
    expect(lerCusto('  ')).toEqual({ tipo: 'vazio' })
  })
  it('aceita o jeito brasileiro e o zero declarado', () => {
    expect(lerCusto('1.234,50')).toEqual({ tipo: 'valor', valor: 1234.5 })
    expect(lerCusto('0')).toEqual({ tipo: 'valor', valor: 0 })
  })
  it('recusa negativo, texto e mais de 2 casas', () => {
    expect(lerCusto('-5').tipo).toBe('erro')
    expect(lerCusto('abc').tipo).toBe('erro')
    expect(lerCusto('1,234').tipo).toBe('erro')
  })
  it('recusa mais de 10 dígitos antes da vírgula', () => {
    expect(lerCusto('12345678901').tipo).toBe('erro')
    expect(lerCusto('1234567890,12').tipo).toBe('valor')
  })
})

describe('custoParaEnviar', () => {
  it('valor troca; vazio limpa o que existia; vazio sobre vazio não manda nada', () => {
    expect(custoParaEnviar({ tipo: 'valor', valor: 10 }, null)).toEqual({ cost: 10 })
    expect(custoParaEnviar({ tipo: 'vazio' }, 50)).toEqual({ cost: null })
    expect(custoParaEnviar({ tipo: 'vazio' }, null)).toEqual({})
  })
})

describe('textoDoCusto', () => {
  it('escreve com vírgula e sem milhar', () => {
    expect(textoDoCusto(1234567.89)).toBe('1234567,89')
    expect(textoDoCusto(null)).toBe('')
  })
})
