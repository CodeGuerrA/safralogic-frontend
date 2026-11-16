import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { mensagemDeErroDoEnvio } from './mensagemDeErroDoEnvio'

describe('mensagemDeErroDoEnvio', () => {
  it('limite por usuário, envio em andamento e anexo grande têm texto próprio', () => {
    expect(mensagemDeErroDoEnvio(new ApiError('x', 429, { code: 'REPORT_EMAIL_RATE_LIMIT' }))).toMatch(
      /5 por minuto e 50 por dia/,
    )
    expect(mensagemDeErroDoEnvio(new ApiError('x', 409, { code: 'REPORT_EMAIL_IN_PROGRESS' }))).toMatch(
      /já está sendo feito/,
    )
    expect(
      mensagemDeErroDoEnvio(new ApiError('x', 422, { code: 'REPORT_EMAIL_ATTACHMENT_TOO_LARGE' })),
    ).toMatch(/15 MB/)
  })

  it('429 sem código (limite por IP) segue com o texto de espera', () => {
    expect(mensagemDeErroDoEnvio(new ApiError('x', 429, {}))).toMatch(/Muitos envios em pouco tempo/)
  })
})
