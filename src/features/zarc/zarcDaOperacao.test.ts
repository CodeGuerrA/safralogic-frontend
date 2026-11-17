import { describe, expect, it } from 'vitest'
import type { ZarcDaOperacao } from '@/api/tipos'
import { linhasDoZarcDaOperacao } from './zarcDaOperacao'

function retrato(sobre: Partial<ZarcDaOperacao> = {}): ZarcDaOperacao {
  return {
    status: 'IN_WINDOW',
    decendio: 31,
    riskPercent: 20,
    ordinance: 'Port.398_de_11-11-2026',
    safra: '2026/2027',
    cultivarCycleCode: 20,
    managementLevel: 1,
    evaluatedAt: '2026-11-16T10:00:00',
    ...sobre,
  }
}

describe('linhasDoZarcDaOperacao', () => {
  it('plantio dentro da janela: veredito com o risco, decêndio e portaria escritos', () => {
    const linhas = linhasDoZarcDaOperacao(retrato())
    expect(linhas[0]).toEqual({
      rotulo: 'ZARC',
      valor: 'Dentro da janela, risco de perda de 20%',
    })
    expect(linhas[1]!.rotulo).toBe('Decêndio')
    expect(linhas[1]!.valor).toMatch(/novembro/i)
    expect(linhas[2]!.valor).toMatch(/^Portaria 398/)
  })

  it('fora da janela diz fora', () => {
    expect(
      linhasDoZarcDaOperacao(retrato({ status: 'OUT_OF_WINDOW', riskPercent: 0 }))[0]!
        .valor,
    ).toBe('Fora da janela')
  })

  it('sem retrato não há linha', () => {
    expect(linhasDoZarcDaOperacao(null)).toEqual([])
    expect(linhasDoZarcDaOperacao(undefined)).toEqual([])
  })

  it('sem decêndio nem portaria, as linhas ficam vazias para o filtro do detalhe', () => {
    const linhas = linhasDoZarcDaOperacao(
      retrato({
        status: 'UNAVAILABLE',
        decendio: null,
        ordinance: null,
        riskPercent: null,
      }),
    )
    expect(linhas.map((l) => l.valor)).toEqual(['Sem janela para avaliar', '', ''])
  })
})
