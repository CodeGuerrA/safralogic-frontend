import { describe, expect, it } from 'vitest'
import { corpoDoEnvio } from './useEnvioDoRelatorio'

describe('corpoDoEnvio', () => {
  it('tira os espaços das pontas e leva só assunto e mensagem', () => {
    const corpo = corpoDoEnvio('  Relatório  ', '\n Olá.\n ')

    expect(corpo).toEqual({ subject: 'Relatório', message: 'Olá.' })
  })
})
