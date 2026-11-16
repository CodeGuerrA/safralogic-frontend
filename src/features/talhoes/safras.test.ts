import { describe, expect, it } from 'vitest'
import type { Ciclo } from '@/api/tipos'
import type { Operacao } from '@/api/tipos'
import { avisoDeSomenteLeitura, escolherSafra, operacoesDaSafra, operacoesSemSafra } from './safras'

function ciclo(id: number, status: Ciclo['status'], startDate: string, endDate: string | null = null): Ciclo {
  return { id, fieldId: 1, name: `Safra ${id}`, culture: 'Soja', startDate, endDate, status }
}

const ativa = ciclo(3, 'ACTIVE', '2026-10-01')
const recente = ciclo(2, 'COMPLETED', '2025-10-01', '2026-03-10')
const antiga = ciclo(1, 'COMPLETED', '2024-10-01', '2025-03-01')

describe('escolherSafra', () => {
  it('sem safra nenhuma, não escolhe nada', () => {
    expect(escolherSafra([], null)).toBeNull()
    expect(escolherSafra(undefined, '3')).toBeNull()
  })

  it('o id do endereço vence, mesmo sendo de uma safra encerrada', () => {
    expect(escolherSafra([antiga, ativa, recente], '1')).toBe(antiga)
  })

  it('sem id no endereço, vale a safra em andamento', () => {
    expect(escolherSafra([antiga, recente, ativa], null)).toBe(ativa)
  })

  it('sem safra em andamento, vale a mais recente pela data de início', () => {
    expect(escolherSafra([antiga, recente], null)).toBe(recente)
  })

  it('id que não é deste talhão cai no padrão, em vez de mostrar nada', () => {
    expect(escolherSafra([antiga, ativa], '999')).toBe(ativa)
    expect(escolherSafra([antiga, ativa], 'abc')).toBe(ativa)
  })
})

describe('avisoDeSomenteLeitura', () => {
  it('escreve a data do encerramento', () => {
    expect(avisoDeSomenteLeitura(recente)).toBe('Safra encerrada em 10/03/2026: só leitura')
  })

  it('sem data de encerramento, não inventa uma', () => {
    expect(avisoDeSomenteLeitura(ciclo(9, 'COMPLETED', '2024-01-01'))).toBe(
      'Safra encerrada: só leitura',
    )
  })
})

function operacao(id: number, fieldId: number, cycleId: string | null): Operacao {
  return {
    id, fieldId, cycleId, type: 'PLANTING', status: 'PENDING', date: '2026-10-01', hora: '07:00',
    produto: null, dosagem: null, area: null, equipamento: null, operador: null,
    variedadeCultura: null, estimativaProdutividade: null, umidadeGraos: null, destino: null,
    completionNotes: null,
  }
}

describe('operacoesDaSafra e operacoesSemSafra', () => {
  const todas = [operacao(1, 10, '3'), operacao(2, 10, '2'), operacao(3, 10, null), operacao(4, 99, '3')]

  it('a safra escolhida só vê as operações dela, neste talhão', () => {
    expect(operacoesDaSafra(todas, 10, ativa).map((o) => o.id)).toEqual([1])
    expect(operacoesDaSafra(todas, 10, recente).map((o) => o.id)).toEqual([2])
  })

  it('sem safra escolhida, valem todas as do talhão', () => {
    expect(operacoesDaSafra(todas, 10, null).map((o) => o.id)).toEqual([1, 2, 3])
    expect(operacoesDaSafra(undefined, 10, null)).toEqual([])
  })

  it('o registro sem safra não entra em nenhuma safra e vai para o grupo próprio', () => {
    expect(operacoesDaSafra(todas, 10, ativa).map((o) => o.id)).not.toContain(3)
    expect(operacoesSemSafra(todas, 10).map((o) => o.id)).toEqual([3])
  })
})
