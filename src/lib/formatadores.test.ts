import { describe, expect, it } from 'vitest'
import {
  formatarArea,
  formatarData,
  formatarDecimal,
  formatarDocumento,
  formatarTelefone,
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

