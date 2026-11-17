import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { mensagemDoErroZarc } from './mensagemDoErro'

// Corpo como o AdvancedErrorResponse do backend: messages (i18n) e code (o motivo da recusa).
const corpo = (code: string | undefined, messages: string[]) => ({
  status: 422,
  messages,
  code,
})

describe('mensagemDoErroZarc', () => {
  it('grupo fora da janela diz o motivo e o que fazer', () => {
    const erro = new ApiError(
      'Grupo da cultivar fora da janela',
      422,
      corpo('CYCLE_NOT_IN_WINDOW', []),
    )
    expect(mensagemDoErroZarc(erro, 'padrão')).toBe(
      'O ZARC não tem este grupo de cultivar para este talhão. Escolha um dos grupos que a janela do talhão mostra.',
    )
  })

  it('janela indisponível por falta de laudo diz o motivo e o que fazer', () => {
    const erro = new ApiError(
      'Janela do ZARC indisponível',
      422,
      corpo('SOIL_DATA_MISSING', []),
    )
    expect(mensagemDoErroZarc(erro, 'padrão')).toMatch(/^Falta o grupo de solo do talhão/)
  })

  it('code que não é motivo da janela usa a mensagem do servidor', () => {
    const erro = new ApiError(
      'Safra encerrada',
      422,
      corpo('CYCLE_READ_ONLY', ['Safra encerrada']),
    )
    expect(mensagemDoErroZarc(erro, 'padrão')).toBe('Safra encerrada')
  })

  it('AVAILABLE no code não vira motivo', () => {
    const erro = new ApiError(
      'Manejo inválido',
      400,
      corpo('AVAILABLE', ['Manejo inválido']),
    )
    expect(mensagemDoErroZarc(erro, 'padrão')).toBe('Manejo inválido')
  })

  it('erro que não veio do servidor usa o padrão', () => {
    expect(mensagemDoErroZarc(new TypeError('Failed to fetch'), 'Sem conexão')).toBe(
      'Sem conexão',
    )
  })
})
