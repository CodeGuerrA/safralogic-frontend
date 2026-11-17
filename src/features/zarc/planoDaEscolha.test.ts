import { describe, expect, it } from 'vitest'
import { avaliacao } from './fixtures'
import { planoDaEscolha } from './planoDaEscolha'
import type { EscolhaDoPlantio } from './PlanejarPlantio'

function escolha(sobre: Partial<EscolhaDoPlantio>): EscolhaDoPlantio {
  return {
    codigoDoCiclo: null,
    data: '',
    avaliacao: undefined,
    confirmouForaDaJanela: false,
    ...sobre,
  }
}

describe('planoDaEscolha', () => {
  it('sem escolha ou com nada escolhido, não há plano e nada falta', () => {
    expect(planoDaEscolha(null)).toEqual({ plano: null })
    expect(planoDaEscolha(escolha({}))).toEqual({ plano: null })
  })

  it('data sem grupo falta o grupo', () => {
    expect(planoDaEscolha(escolha({ data: '2026-11-16' }))).toEqual({ falta: 'grupo' })
  })

  it('grupo sem data falta a data', () => {
    expect(planoDaEscolha(escolha({ codigoDoCiclo: 20 }))).toEqual({ falta: 'data' })
  })

  it('fora da janela sem confirmar falta a confirmação; confirmada, vira plano', () => {
    const fora = avaliacao({ status: 'OUT_OF_WINDOW' })
    const base = { codigoDoCiclo: 20, data: '2026-12-28', avaliacao: fora }
    expect(planoDaEscolha(escolha(base))).toEqual({ falta: 'confirmacao' })
    expect(planoDaEscolha(escolha({ ...base, confirmouForaDaJanela: true }))).toEqual({
      plano: { cultivarCycleCode: 20, plannedPlantingDate: '2026-12-28' },
    })
  })

  it('grupo e data dentro da janela viram o plano', () => {
    expect(
      planoDaEscolha(
        escolha({ codigoDoCiclo: 21, data: '2026-11-16', avaliacao: avaliacao() }),
      ),
    ).toEqual({ plano: { cultivarCycleCode: 21, plannedPlantingDate: '2026-11-16' } })
  })
})
