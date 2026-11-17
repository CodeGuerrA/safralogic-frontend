import { describe, expect, it } from 'vitest'
import { hojeIso } from './relogio'

describe('relogio', () => {
  it('hojeIso é o dia de Brasília, não o da máquina: 23h30 de Brasília ainda é o dia anterior em UTC', () => {
    expect(hojeIso(new Date('2026-11-17T02:30:00Z'))).toBe('2026-11-16')
  })

  it('hojeIso vira o dia à meia-noite de Brasília (03h UTC)', () => {
    expect(hojeIso(new Date('2026-11-17T03:30:00Z'))).toBe('2026-11-17')
  })
})
