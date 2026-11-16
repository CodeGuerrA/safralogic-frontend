import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/client'
import { mensagemDeErroDoEnvio } from './mensagemDeErroDoEnvio'

describe('mensagemDeErroDoEnvio', () => {
  it('limite por usuário, envio em andamento e anexo grande têm texto próprio', () => {
    expect(mensagemDeErroDoEnvio(new ApiError('x', 429, { code: 'REPORT_EMAIL_RATE_LIMIT' }))).toMatch(
      /limite de envios por e-mail/,
    )
    expect(mensagemDeErroDoEnvio(new ApiError('x', 409, { code: 'REPORT_EMAIL_IN_PROGRESS' }))).toMatch(
      /já está sendo feito/,
    )
    expect(
      mensagemDeErroDoEnvio(new ApiError('x', 422, { code: 'REPORT_EMAIL_ATTACHMENT_TOO_LARGE' })),
    ).toMatch(/grande demais para ir por e-mail/)
  })

  it('a mesma chave com outro texto (422) pede para conferir o assunto e a mensagem', () => {
    expect(mensagemDeErroDoEnvio(new ApiError('x', 422, { code: 'REPORT_EMAIL_KEY_REUSED' }))).toMatch(
      /outro texto/,
    )
  })

  it('429 sem código (limite por IP) segue com o texto de espera', () => {
    expect(mensagemDeErroDoEnvio(new ApiError('x', 429, {}))).toMatch(/Muitos envios em pouco tempo/)
  })
})
