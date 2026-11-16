import { describe, expect, it } from 'vitest'
import { lerValor } from './numero'
import { textoDoTotal } from './total'
import { faltaDaLinha, type LinhaDeInsumo } from './useInsumosDaOperacao'

const SUBSTANTIVO = { singular: 'insumo', plural: 'insumos' }

describe('lerValor', () => {
  it('aceita vírgula e rejeita zero, negativo e texto', () => {
    expect(lerValor('12,5')).toBe(12.5)
    expect(lerValor('0')).toBeUndefined()
    expect(lerValor('0', true)).toBe(0)
    expect(lerValor('-3')).toBeUndefined()
    expect(lerValor('abc')).toBeUndefined()
    expect(lerValor('')).toBeUndefined()
  })
})

describe('textoDoTotal', () => {
  it('escreve a faixa mostrada e o total', () => {
    expect(textoDoTotal(0, 20, 143, 20, SUBSTANTIVO)).toBe('Mostrando 1–20 de 143 insumos')
    expect(textoDoTotal(7, 3, 143, 20, SUBSTANTIVO)).toBe('Mostrando 141–143 de 143 insumos')
  })
  it('usa o singular com um só e fica vazio sem nenhum', () => {
    expect(textoDoTotal(0, 1, 1, 20, SUBSTANTIVO)).toBe('Mostrando 1–1 de 1 insumo')
    expect(textoDoTotal(0, 0, 0, 20, SUBSTANTIVO)).toBe('')
  })
})

describe('faltaDaLinha', () => {
  const linha = (quantidade: string, saldo: number | null): LinhaDeInsumo => ({
    insumoId: 1,
    nome: 'Ureia',
    unidade: 'KG',
    quantidade,
    saldo,
    custoUnitario: 3,
  })
  it('é a diferença entre o pedido e o saldo', () => {
    expect(faltaDaLinha(linha('150', 100))).toBe(50)
  })
  it('é zero quando o saldo cobre, quando a quantidade é inválida ou o saldo é desconhecido', () => {
    expect(faltaDaLinha(linha('80', 100))).toBe(0)
    expect(faltaDaLinha(linha('', 100))).toBe(0)
    expect(faltaDaLinha(linha('50', null))).toBe(0)
  })
})
