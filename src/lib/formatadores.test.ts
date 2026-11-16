import { describe, expect, it } from 'vitest'
import {
  formatarArea,
  formatarCasas,
  formatarData,
  formatarDecimal,
  formatarDocumento,
  formatarMoeda,
  formatarTelefone,
  lerDecimal,
  lerDecimalBrasileiro,
} from './formatadores'

describe('formatarDocumento', () => {
  it('formata CPF', () => {
    expect(formatarDocumento('12345678901')).toBe('123.456.789-01')
  })

  it('formata CNPJ', () => {
    expect(formatarDocumento('12345678000199')).toBe('12.345.678/0001-99')
  })

  it('devolve o original quando não é CPF nem CNPJ', () => {
    expect(formatarDocumento('123')).toBe('123')
  })

  it('usa traço para vazio', () => {
    expect(formatarDocumento(null)).toBe('—')
    expect(formatarDocumento('')).toBe('—')
  })
})

describe('formatarTelefone', () => {
  it('formata celular com DDD', () => {
    expect(formatarTelefone('62987654321')).toBe('(62) 98765-4321')
  })

  it('formata fixo com DDD', () => {
    expect(formatarTelefone('6232345678')).toBe('(62) 3234-5678')
  })

  it('descarta o prefixo 55 que vem do WhatsApp', () => {
    expect(formatarTelefone('5562987654321')).toBe('(62) 98765-4321')
  })

  it('formata sem DDD', () => {
    expect(formatarTelefone('987654321')).toBe('98765-4321')
  })
})

describe('formatarArea', () => {
  it('usa separador brasileiro e sufixo ha', () => {
    expect(formatarArea(1234.5)).toBe('1.234,5 ha')
  })

  it('usa traço para nulo — zero não é o mesmo que sem informação', () => {
    expect(formatarArea(null)).toBe('—')
    expect(formatarArea(0)).toBe('0 ha')
  })
})

describe('formatarData', () => {
  it('converte ISO para o formato brasileiro', () => {
    expect(formatarData('2025-10-01')).toBe('01/10/2025')
  })

  it('usa traço para vazio', () => {
    expect(formatarData(null)).toBe('—')
    expect(formatarData('')).toBe('—')
  })
})

describe('formatarDecimal', () => {
  it('preserva a escala que o backend enviou', () => {
    expect(formatarDecimal('3.00')).toBe('3,00')
    expect(formatarDecimal('1750')).toBe('1.750')
    expect(formatarDecimal('425.37')).toBe('425,37')
  })

  it('mostra travessao quando nao ha valor', () => {
    expect(formatarDecimal(null)).toBe('—')
    expect(formatarDecimal(undefined)).toBe('—')
  })
})

/*
 * O agrônomo digita como no laudo: vírgula decimal. Ponto também é aceito (teclado
 * numérico de celular em inglês), mas nunca os dois juntos: "1.200,5" seria lido
 * como milhar por uns e como 1,2 por outros — um erro de mil vezes na área.
 */
describe('lerDecimal', () => {
  it('aceita vírgula ou ponto como separador decimal', () => {
    expect(lerDecimal('2,5')).toEqual({ tipo: 'numero', valor: 2.5 })
    expect(lerDecimal('2.5')).toEqual({ tipo: 'numero', valor: 2.5 })
    expect(lerDecimal(' 0,375 ')).toEqual({ tipo: 'numero', valor: 0.375 })
    expect(lerDecimal(',5')).toEqual({ tipo: 'numero', valor: 0.5 })
    expect(lerDecimal('85')).toEqual({ tipo: 'numero', valor: 85 })
  })

  it('campo em branco é vazio, não zero', () => {
    expect(lerDecimal('')).toEqual({ tipo: 'vazio' })
    expect(lerDecimal('   ')).toEqual({ tipo: 'vazio' })
  })

  it('recusa separador de milhar, letras e expoente', () => {
    expect(lerDecimal('1.200,5')).toEqual({ tipo: 'invalido' })
    expect(lerDecimal('1,2,3')).toEqual({ tipo: 'invalido' })
    expect(lerDecimal('2,5a')).toEqual({ tipo: 'invalido' })
    expect(lerDecimal(',')).toEqual({ tipo: 'invalido' })
    expect(lerDecimal('1e3')).toEqual({ tipo: 'invalido' })
  })

  it('lê o negativo para a validação dizer que não pode', () => {
    expect(lerDecimal('-1')).toEqual({ tipo: 'numero', valor: -1 })
  })

  it('aceita o número a meio caminho da digitação e recusa o que não tem dígito', () => {
    expect(lerDecimal('5,')).toEqual({ tipo: 'numero', valor: 5 })
    expect(lerDecimal('-5.')).toEqual({ tipo: 'numero', valor: -5 })
    expect(lerDecimal('-,5')).toEqual({ tipo: 'numero', valor: -0.5 })
    expect(lerDecimal('-')).toEqual({ tipo: 'invalido' })
    expect(lerDecimal('-,')).toEqual({ tipo: 'invalido' })
    expect(lerDecimal('5-')).toEqual({ tipo: 'invalido' })
  })

  /* Hotspot S5852: a regex antiga levava tempo quadrático (~1 s com 40 mil dígitos). */
  it('responde na hora mesmo com texto enorme que não fecha', () => {
    const inicio = performance.now()
    expect(lerDecimal(`${'1'.repeat(40_000)}x`)).toEqual({ tipo: 'invalido' })
    expect(performance.now() - inicio).toBeLessThan(50)
  })
})

describe('formatarMoeda e formatarCasas', () => {
  it('moeda em reais com vírgula decimal e milhar com ponto', () => {
    expect(formatarMoeda(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50')
    expect(formatarMoeda(null)).toBe('—')
  })

  it('casas fixas, mesmo quando o número é inteiro', () => {
    expect(formatarCasas(62.5, 2)).toBe('62,50')
    expect(formatarCasas(60, 2)).toBe('60,00')
    expect(formatarCasas(undefined, 2)).toBe('—')
  })
})

describe('lerDecimalBrasileiro (ponto é milhar, vírgula é decimal)', () => {
  it.each([
    ['9.100', 9100],
    ['9.100,5', 9100.5],
    ['9.100,00', 9100],
    ['9100', 9100],
    ['9,5', 9.5],
    ['1.234.567,89', 1234567.89],
    ['0,5', 0.5],
    ['100.000', 100000],
    [' 9.100 ', 9100],
  ])('lê "%s" como %d', (texto, esperado) => {
    expect(lerDecimalBrasileiro(texto)).toEqual({ tipo: 'numero', valor: esperado })
  })

  it('ponto que não forma milhar continua decimal (teclado em inglês, laudo)', () => {
    expect(lerDecimalBrasileiro('2.5')).toEqual({ tipo: 'numero', valor: 2.5 })
    expect(lerDecimalBrasileiro('9.1')).toEqual({ tipo: 'numero', valor: 9.1 })
    expect(lerDecimalBrasileiro('0.375')).toEqual({ tipo: 'numero', valor: 0.375 })
    expect(lerDecimalBrasileiro('12.3456')).toEqual({ tipo: 'numero', valor: 12.3456 })
  })

  it('recusa o que mistura os padrões ou agrupa errado', () => {
    expect(lerDecimalBrasileiro('1,234.5')).toEqual({ tipo: 'invalido' })
    expect(lerDecimalBrasileiro('1.23.456')).toEqual({ tipo: 'invalido' })
    expect(lerDecimalBrasileiro('9.10,5')).toEqual({ tipo: 'invalido' })
    expect(lerDecimalBrasileiro('1,2,3')).toEqual({ tipo: 'invalido' })
  })

  it('em branco é vazio, nunca zero', () => {
    expect(lerDecimalBrasileiro('   ')).toEqual({ tipo: 'vazio' })
  })

  it('sem custo quadrático em texto longo', () => {
    expect(lerDecimalBrasileiro(`1${'.000'.repeat(20_000)}x`)).toEqual({ tipo: 'invalido' })
  })
})

describe('lerDecimal fica como estava (laudo e calculadora dependem do ponto decimal)', () => {
  it('"2.500" é 2,5 e "9.100" é 9,1; só a colheita usa o padrão brasileiro', () => {
    expect(lerDecimal('2.500')).toEqual({ tipo: 'numero', valor: 2.5 })
    expect(lerDecimal('9.100')).toEqual({ tipo: 'numero', valor: 9.1 })
  })
})
