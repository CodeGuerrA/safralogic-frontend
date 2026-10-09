import { describe, expect, it } from 'vitest'
import { dataPorExtenso, diasEntre, hojeIso } from './datas'

describe('datas', () => {
  it('hojeIso usa o dia local, não o UTC (22h em Brasília já é amanhã em UTC)', () => {
    expect(hojeIso(new Date(2026, 9, 9, 22, 30))).toBe('2026-10-09')
  })

  it('diasEntre conta para frente e para trás', () => {
    expect(diasEntre('2026-10-09', '2026-10-16')).toBe(7)
    expect(diasEntre('2026-10-09', '2026-10-07')).toBe(-2)
    expect(diasEntre('2026-10-31', '2026-11-01')).toBe(1)
  })

  it('dataPorExtenso escreve o dia da semana com maiúscula', () => {
    expect(dataPorExtenso('2026-10-09')).toBe('Sexta-feira, 9 de outubro de 2026')
  })
})
