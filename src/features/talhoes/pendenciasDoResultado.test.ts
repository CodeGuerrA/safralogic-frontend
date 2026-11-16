import { describe, expect, it } from 'vitest'
import type { ResultadoDaSafra } from '@/api/tipos'
import { pendenciasDoResultado } from './pendenciasDoResultado'

const base = {
  totalCost: 1000,
  operationsWithoutCost: 0,
  areaHectares: 10,
  harvestedBags: 500,
  salePricePerBag: 100,
  expectedSalePricePerBag: null,
  status: 'ACTIVE',
} as unknown as ResultadoDaSafra

const com = (r: Record<string, unknown>) =>
  ({ ...base, ...r }) as unknown as ResultadoDaSafra

describe('pendenciasDoResultado', () => {
  it('nada falta: lista vazia', () => {
    expect(pendenciasDoResultado(base)).toEqual([])
  })
  it('só o preço faltando: pendência de preço; só a colheita: pendência de sacas', () => {
    expect(
      pendenciasDoResultado(com({ salePricePerBag: null })).map((p) => p.chave),
    ).toEqual(['preco'])
    expect(
      pendenciasDoResultado(com({ harvestedBags: null })).map((p) => p.chave),
    ).toEqual(['colheita'])
  })
  it('custo, colheita (com preço) e área, nessa ordem', () => {
    const lista = pendenciasDoResultado(
      com({
        operationsWithoutCost: 2,
        harvestedBags: null,
        salePricePerBag: null,
        areaHectares: null,
      }),
    )
    expect(lista.map((p) => p.chave)).toEqual([
      'custo',
      'colheita',
      'precoEsperado',
      'area',
    ])
  })
  it('custo parcial vira pendência e avisa que o total está incompleto', () => {
    const [p] = pendenciasDoResultado(com({ operationsWithoutCost: 1 }))
    expect(p?.titulo).toBe('Informe o custo de 1 operação')
    expect(p?.efeito).toMatch(/parcial/)
  })
  it('30 operações sem custo e área zero', () => {
    const lista = pendenciasDoResultado(
      com({ operationsWithoutCost: 30, totalCost: null, areaHectares: 0 }),
    )
    expect(lista[0]?.titulo).toBe('Informe o custo de 30 operações')
    expect(lista[0]?.efeito).toMatch(/Sem ele/)
    expect(lista.map((p) => p.chave)).toContain('area')
  })
  describe('preço esperado', () => {
    const semPrecoNenhum = {
      harvestedBags: null,
      salePricePerBag: null,
      expectedSalePricePerBag: null,
    }

    it('safra em andamento sem preço da colheita nem esperado: pede o preço esperado, que dá o ponto de equilíbrio', () => {
      const lista = pendenciasDoResultado(com(semPrecoNenhum))
      const esperado = lista.find((p) => p.chave === 'precoEsperado')
      expect(esperado?.titulo).toBe('Informe o preço esperado da saca')
      expect(esperado?.efeito).toMatch(/ponto de equilíbrio antes da colheita/)
      expect(esperado?.acao).toBe('precoEsperado')
    })
    it('com o preço esperado informado, não pede de novo', () => {
      const lista = pendenciasDoResultado(
        com({ ...semPrecoNenhum, expectedSalePricePerBag: 120 }),
      )
      expect(lista.map((p) => p.chave)).not.toContain('precoEsperado')
    })
    it('com sacas lançadas e sem preço, a pendência do preço da saca já cobre: não pede o esperado', () => {
      const lista = pendenciasDoResultado(
        com({ salePricePerBag: null, expectedSalePricePerBag: null }),
      )
      expect(lista.map((p) => p.chave)).toEqual(['preco'])
    })
    it('com o preço da colheita, não pede o esperado', () => {
      expect(pendenciasDoResultado(base).map((p) => p.chave)).toEqual([])
    })
    it('safra encerrada não pede o preço esperado (só leitura)', () => {
      const lista = pendenciasDoResultado(com({ ...semPrecoNenhum, status: 'COMPLETED' }))
      expect(lista.map((p) => p.chave)).not.toContain('precoEsperado')
    })
    it('a pendência vem depois da colheita e antes da área', () => {
      const lista = pendenciasDoResultado(com({ ...semPrecoNenhum, areaHectares: null }))
      expect(lista.map((p) => p.chave)).toEqual(['colheita', 'precoEsperado', 'area'])
    })
  })
})
