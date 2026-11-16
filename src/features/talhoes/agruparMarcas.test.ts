import { describe, expect, it } from 'vitest'
import {
  distribuirMarcas,
  MAX_FAIXAS,
  piorSituacao,
  type ItemDaLinha,
  type Situacao,
} from './agruparMarcas'

const PIXELS_POR_DIA = 3 // uma safra de 100 dias cabe em 300 px, como no celular

function itens(quantidade: number, situacao: (i: number) => Situacao = () => 'feita') {
  return Array.from({ length: quantidade }, (_, i): ItemDaLinha<number> => ({
    item: i,
    situacao: situacao(i),
    dias: Math.floor((i * 100) / Math.max(quantidade, 1)),
  }))
}

function contar(marcas: ReturnType<typeof distribuirMarcas<number>>) {
  return marcas.reduce((soma, m) => soma + (m.tipo === 'grupo' ? m.itens.length : 1), 0)
}

describe('distribuirMarcas', () => {
  it('sem operações, não há marcas', () => {
    expect(distribuirMarcas([], PIXELS_POR_DIA)).toEqual([])
  })

  it('uma operação fica sozinha na primeira faixa', () => {
    const marcas = distribuirMarcas(itens(1), PIXELS_POR_DIA)
    expect(marcas).toHaveLength(1)
    expect(marcas[0]).toMatchObject({ tipo: 'simples', faixa: 0 })
  })

  it('operações espaçadas não viram grupo', () => {
    const espacadas = [0, 20, 40, 60].map((dias, i) => ({
      item: i,
      situacao: 'feita' as const,
      dias,
    }))
    const marcas = distribuirMarcas(espacadas, PIXELS_POR_DIA)
    expect(marcas.every((m) => m.tipo === 'simples')).toBe(true)
  })

  it.each([30, 100])('com %i operações nunca passa de duas faixas e não perde nenhuma', (n) => {
    const marcas = distribuirMarcas(itens(n), PIXELS_POR_DIA)
    expect(Math.max(...marcas.map((m) => m.faixa)) + 1).toBeLessThanOrEqual(MAX_FAIXAS)
    expect(contar(marcas)).toBe(n)
    expect(marcas.some((m) => m.tipo === 'grupo')).toBe(true)
  })

  it('várias operações no mesmo dia viram um grupo que soma todas', () => {
    const mesmoDia = Array.from({ length: 7 }, (_, i): ItemDaLinha<number> => ({
      item: i,
      situacao: 'feita',
      dias: 10,
    }))
    const marcas = distribuirMarcas(mesmoDia, PIXELS_POR_DIA)
    const grupos = marcas.filter((m) => m.tipo === 'grupo')
    expect(marcas.length).toBeLessThanOrEqual(MAX_FAIXAS)
    expect(contar(marcas)).toBe(7)
    expect(grupos.length).toBeGreaterThan(0)
  })

  it('marcas da mesma faixa nunca se sobrepõem', () => {
    const marcas = distribuirMarcas(itens(100), PIXELS_POR_DIA)
    for (let faixa = 0; faixa < MAX_FAIXAS; faixa++) {
      const xs = marcas.filter((m) => m.faixa === faixa).map((m) => m.x)
      for (let i = 1; i < xs.length; i++) {
        expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(36)
      }
    }
  })

  it('o grupo leva o pior estado de dentro', () => {
    const mistas: ItemDaLinha<number>[] = [
      { item: 0, situacao: 'feita', dias: 5 },
      { item: 1, situacao: 'feita', dias: 5 },
      { item: 2, situacao: 'pendente', dias: 5 },
      { item: 3, situacao: 'atrasada', dias: 5 },
    ]
    const grupo = distribuirMarcas(mistas, PIXELS_POR_DIA).find((m) => m.tipo === 'grupo')
    expect(grupo?.situacao).toBe('atrasada')

    const semAtraso = distribuirMarcas(mistas.slice(0, 3), PIXELS_POR_DIA).find(
      (m) => m.tipo === 'grupo',
    )
    expect(semAtraso?.situacao).toBe('pendente')
  })
})

describe('distribuirMarcas, safra com dias de pico', () => {
  it('30 operações com 1/4 em três dias quentes seguem em duas faixas', () => {
    const quentes = [20, 21, 60]
    const lista = Array.from({ length: 30 }, (_, i): ItemDaLinha<number> => ({
      item: i,
      situacao: i % 9 === 0 ? 'pendente' : 'feita',
      dias: i % 4 === 0 ? quentes[i % 3]! : Math.floor((i * 150) / 30),
    })).sort((a, b) => a.dias - b.dias)
    for (const px of [2, 3.5, 7]) {
      const marcas = distribuirMarcas(lista, px)
      expect(new Set(marcas.map((m) => m.faixa)).size).toBeLessThanOrEqual(MAX_FAIXAS)
      expect(contar(marcas)).toBe(30)
    }
  })
})

describe('piorSituacao', () => {
  it('atrasada vence a fazer, que vence feita', () => {
    expect(piorSituacao(['feita', 'pendente', 'atrasada'])).toBe('atrasada')
    expect(piorSituacao(['feita', 'pendente'])).toBe('pendente')
    expect(piorSituacao(['feita', 'feita'])).toBe('feita')
  })
})
