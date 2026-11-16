import { describe, expect, it } from 'vitest'
import { horaDeVencimento, interpretarLinhaResumo, TITULO_ACAO } from './resumoAcao'

describe('interpretarLinhaResumo', () => {
  it('separa rótulo e valor', () => {
    expect(interpretarLinhaResumo('Fazenda: Esperança')).toEqual({ rotulo: 'Fazenda', valor: 'Esperança', antes: null })
  })

  it('separa antes e depois na alteração', () => {
    expect(interpretarLinhaResumo('Cidade: Sorriso → Sinop')).toEqual({
      rotulo: 'Cidade',
      antes: 'Sorriso',
      valor: 'Sinop',
    })
  })

  it('mantém dois pontos dentro do valor', () => {
    expect(interpretarLinhaResumo('Horário: 08:30 às 16:00')).toMatchObject({ rotulo: 'Horário', valor: '08:30 às 16:00' })
  })

  it('linha sem rótulo vira só valor', () => {
    expect(interpretarLinhaResumo('Sem rótulo')).toEqual({ rotulo: '', valor: 'Sem rótulo', antes: null })
  })
})

describe('TITULO_ACAO e horaDeVencimento', () => {
  it('tem título para os quatro tipos', () => {
    expect(Object.keys(TITULO_ACAO).sort()).toEqual(['agendar', 'criar', 'editar', 'reagendar'])
  })

  it('devolve vazio para data inválida', () => {
    expect(horaDeVencimento('lixo')).toBe('')
    expect(horaDeVencimento('2026-11-16T17:10:00Z')).toMatch(/^\d{2}:\d{2}$/)
  })
})
