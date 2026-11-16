import { describe, expect, it } from 'vitest'
import {
  assuntoInicial,
  formatarTamanhoDoArquivo,
  modeloPadrao,
  MODELOS_DE_MENSAGEM,
  textoDoModelo,
} from './modelosDeMensagem'

describe('modelos de mensagem', () => {
  it('não repete a palavra "talhão" quando o nome já a traz', () => {
    for (const modelo of MODELOS_DE_MENSAGEM) {
      expect(modelo.texto('Talhão 01')).not.toMatch(/talhão Talhão/i)
    }
  })

  it('sem talhão, o texto e o assunto não deixam sobra', () => {
    for (const modelo of MODELOS_DE_MENSAGEM) {
      expect(modelo.texto('')).not.toMatch(/\(\)| {2}/)
    }
    expect(assuntoInicial('visit', '')).toBe('Relatório de Visita Técnica')
  })

  it('o texto de cada modelo cita o talhão', () => {
    for (const modelo of MODELOS_DE_MENSAGEM) {
      expect(modelo.texto('Talhão 12')).toContain('Talhão 12')
    }
  })

  it('o modelo inicial segue o tipo do relatório', () => {
    expect(modeloPadrao('visit')).toBe('visita')
    expect(modeloPadrao('full-season')).toBe('safra')
    expect(textoDoModelo('laudo', 'T1')).toContain('laudo de solo')
  })

  it('o assunto inicial diz o tipo e o talhão', () => {
    expect(assuntoInicial('visit', 'Talhão 12')).toBe('Relatório de Visita Técnica - Talhão 12')
  })

  it('o tamanho do anexo usa o mesmo texto do e-mail', () => {
    expect(formatarTamanhoDoArquivo(900)).toBe('900 B')
    expect(formatarTamanhoDoArquivo(245_760)).toBe('240 KB')
    expect(formatarTamanhoDoArquivo(1_258_291)).toBe('1,2 MB')
  })
})
