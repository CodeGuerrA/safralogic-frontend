import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { mensagemDoErro } from './assistente'

describe('mensagemDoErro', () => {
  it('usa o motivo que o servidor deu', () => {
    expect(mensagemDoErro(new ApiError('Muitas mensagens em pouco tempo.', 429), 'sem rede')).toBe(
      'Muitas mensagens em pouco tempo.',
    )
  })

  it('usa o texto de fallback quando o erro não veio do servidor', () => {
    expect(mensagemDoErro(new Error('rede caiu'), 'sem rede')).toBe('sem rede')
    expect(mensagemDoErro('texto solto', 'sem rede')).toBe('sem rede')
  })
})
