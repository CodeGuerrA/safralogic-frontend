import { describe, expect, it } from 'vitest'
import { colunasNumericas, ehNumeroPtBr } from './numerosDaTabela'

describe('ehNumeroPtBr', () => {
  it.each([
    '1.234,5',
    '12 %',
    '12%',
    'R$ 3.400,00',
    'R$3.400,00',
    '2,5 t/ha',
    '62 sc/ha',
    '0,8',
    '1500',
    '-3,2',
    '120,5 ha',
    '1.234.567,89',
  ])('reconhece %s', (texto) => expect(ehNumeroPtBr(texto)).toBe(true))

  it.each(['Soja', '12/03/2026', '2025/26', '3 de 12', '', '—', 'Fazenda 2', '1.23,4', '12.5', '1,2,3', '12345678901', '66999990000', '12345678909'])(
    'não reconhece "%s"',
    (texto) => expect(ehNumeroPtBr(texto)).toBe(false),
  )

  it('ignora espaços nas pontas', () => {
    expect(ehNumeroPtBr('  42 ha ')).toBe(true)
  })
})

describe('colunasNumericas', () => {
  it('marca só a coluna em que todo valor é número', () => {
    const linhas = [
      ['Soja', '62 sc/ha', '12/03/2026'],
      ['Milho', '110 sc/ha', '04/05/2026'],
    ]
    expect(colunasNumericas(linhas)).toEqual([false, true, false])
  })

  it('não conta célula sem dado contra a coluna', () => {
    expect(colunasNumericas([['1.234,5'], ['—'], ['n/d'], ['']])).toEqual([true])
  })

  it('uma coluna só de células sem dado não é numérica', () => {
    expect(colunasNumericas([['—'], ['']])).toEqual([false])
  })

  it('coluna de CPF, de telefone ou de ano fica à esquerda', () => {
    expect(colunasNumericas([['12345678909'], ['98765432100']])).toEqual([false])
    expect(colunasNumericas([['66999990000']])).toEqual([false])
    expect(colunasNumericas([['2024'], ['2025'], ['1999']])).toEqual([false])
  })

  it('número comum de 4 dígitos fora do intervalo de anos continua numérico', () => {
    expect(colunasNumericas([['1500'], ['3200']])).toEqual([true])
    expect(colunasNumericas([['2024'], ['5.000']])).toEqual([true])
  })

  it('uma única célula de texto desfaz a coluna numérica', () => {
    expect(colunasNumericas([['10 ha'], ['pendente']])).toEqual([false])
  })

  it('linha mais curta conta como sem dado', () => {
    expect(colunasNumericas([['a', '1'], ['b']])).toEqual([false, true])
  })
})
