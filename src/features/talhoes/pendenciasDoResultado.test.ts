import { describe, expect, it } from 'vitest'
import type { ResultadoDaSafra } from '@/api/tipos'
import { pendenciasDoResultado } from './pendenciasDoResultado'

const base = {
  totalCost: 1000,
  operationsWithoutCost: 0,
  areaHectares: 10,
  harvestedBags: 500,
  salePricePerBag: 100,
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
    expect(lista.map((p) => p.chave)).toEqual(['custo', 'colheita', 'area'])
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
})
