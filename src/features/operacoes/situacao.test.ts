import { describe, expect, it } from 'vitest'
import type { Operacao } from '@/api/tipos'
import {
  distanciaDeHoje,
  estaAtrasada,
  pendentesNosProximosDias,
  proximaOperacao,
  quandoAcontece,
} from './situacao'

const HOJE = '2026-11-03'

function operacao(parcial: Partial<Operacao>): Operacao {
  return {
    id: 1,
    fieldId: 100,
    cycleId: null,
    type: 'SPRAYING',
    status: 'PENDING',
    date: HOJE,
    hora: '06:00',
    produto: null,
    dosagem: null,
    area: null,
    equipamento: null,
    operador: null,
    variedadeCultura: null,
    estimativaProdutividade: null,
    umidadeGraos: null,
    destino: null,
  completionNotes: null,
    ...parcial,
  }
}

describe('situação das operações', () => {
  it('atrasada é só a pendente de data passada', () => {
    expect(estaAtrasada(operacao({ date: '2026-11-01' }), HOJE)).toBe(true)
    expect(
      estaAtrasada(operacao({ date: '2026-11-01', status: 'COMPLETED' }), HOJE),
    ).toBe(false)
    expect(estaAtrasada(operacao({ date: HOJE }), HOJE)).toBe(false)
  })

  it('a próxima é a pendente mais cedo, mesmo atrasada, e ignora as finalizadas', () => {
    const lista = [
      operacao({ id: 1, date: '2026-11-20' }),
      operacao({ id: 2, date: '2026-10-01', status: 'COMPLETED' }),
      operacao({ id: 3, date: '2026-11-01' }),
    ]
    expect(proximaOperacao(lista)?.id).toBe(3)
    expect(proximaOperacao([operacao({ status: 'COMPLETED' })])).toBeUndefined()
  })

  it('escreve quando acontece', () => {
    expect(quandoAcontece(operacao({ date: HOJE }), HOJE)).toBe('Hoje, às 06:00')
    expect(quandoAcontece(operacao({ date: '2026-11-01' }), HOJE)).toBe(
      'Atrasada, era 01/11/2026',
    )
    expect(quandoAcontece(operacao({ date: '2026-11-20', hora: '07:30' }), HOJE)).toBe(
      '20/11/2026, às 07:30',
    )
  })

  it('a semana conta de hoje até 7 dias, só pendentes', () => {
    const lista = [
      operacao({ id: 1, date: HOJE }),
      operacao({ id: 2, date: '2026-11-10' }),
      operacao({ id: 3, date: '2026-11-11' }),
      operacao({ id: 4, date: '2026-11-02' }),
      operacao({ id: 5, date: '2026-11-05', status: 'COMPLETED' }),
    ]
    expect(pendentesNosProximosDias(lista, 7, HOJE).map((o) => o.id)).toEqual([1, 2])
  })
})

describe('distanciaDeHoje', () => {
  it('conta os dias para frente e para trás do mesmo jeito (a ordem "mais próxima de hoje")', () => {
    expect(distanciaDeHoje(operacao({ date: '2026-11-06' }), HOJE)).toBe(3)
    expect(distanciaDeHoje(operacao({ date: '2026-10-31' }), HOJE)).toBe(3)
    expect(distanciaDeHoje(operacao({ date: HOJE }), HOJE)).toBe(0)
  })
})
