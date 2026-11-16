import { describe, expect, it } from 'vitest'
import { novaChaveDeEnvio } from './chaveDeEnvio'

describe('novaChaveDeEnvio', () => {
  it('tem o formato que o servidor aceita e muda a cada chamada', () => {
    const a = novaChaveDeEnvio()
    const b = novaChaveDeEnvio()
    expect(a).toMatch(/^[A-Za-z0-9_-]{8,64}$/)
    expect(a).not.toBe(b)
  })
})
