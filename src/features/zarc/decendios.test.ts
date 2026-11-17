import { describe, expect, it } from 'vitest'
import {
  decendioDaData,
  descricaoDoDecendio,
  mesDoDecendio,
  nomeDoDecendio,
  primeiroDiaDoDecendio,
} from './decendios'

describe('decendioDaData', () => {
  it('dec1 é 1 a 10 de janeiro e dec36 é 21 a 31 de dezembro', () => {
    expect(decendioDaData('2026-01-01')).toBe(1)
    expect(decendioDaData('2026-01-10')).toBe(1)
    expect(decendioDaData('2026-01-11')).toBe(2)
    expect(decendioDaData('2026-01-21')).toBe(3)
    expect(decendioDaData('2026-12-31')).toBe(36)
  })

  it('29 de fevereiro de ano bissexto é o decêndio 6', () => {
    expect(decendioDaData('2028-02-29')).toBe(6)
  })

  it('o dia 31 cai no terceiro decêndio do mês', () => {
    expect(decendioDaData('2026-07-31')).toBe(21)
  })

  it('16 de novembro de 2026 é o decêndio 32', () => {
    expect(decendioDaData('2026-11-16')).toBe(32)
  })
})

describe('descricaoDoDecendio', () => {
  it('escreve o mês e o período', () => {
    expect(descricaoDoDecendio(1)).toBe('Janeiro, de 1 a 10')
    expect(descricaoDoDecendio(32)).toBe('Novembro, de 11 a 20')
    expect(descricaoDoDecendio(36)).toBe('Dezembro, do dia 21 ao fim do mês')
  })

  it('mesDoDecendio vai de 0 a 11', () => {
    expect(mesDoDecendio(1)).toBe(0)
    expect(mesDoDecendio(36)).toBe(11)
  })
})

describe('nomeDoDecendio', () => {
  it('escreve o ordinal e o mês', () => {
    expect(nomeDoDecendio(29)).toBe('2º decêndio de outubro')
    expect(nomeDoDecendio(1)).toBe('1º decêndio de janeiro')
  })
})

describe('primeiroDiaDoDecendio', () => {
  it('do decêndio de hoje em diante vale o ano de hoje; o que já passou vale o ano seguinte', () => {
    expect(primeiroDiaDoDecendio(33, '2026-11-16')).toBe('2026-11-21')
    expect(primeiroDiaDoDecendio(32, '2026-11-16')).toBe('2026-11-11')
    expect(primeiroDiaDoDecendio(28, '2026-11-16')).toBe('2027-10-01')
  })
})
