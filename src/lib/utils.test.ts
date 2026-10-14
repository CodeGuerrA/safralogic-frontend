import { describe, expect, it } from 'vitest'
import { cn } from './utils'

describe('cn', () => {
  it('junta classes simples', () => {
    expect(cn('px-2', 'py-1')).toBe('px-2 py-1')
  })

  it('resolve conflito do Tailwind mantendo a última', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })

  it('trata o tamanho de texto da identidade como tamanho, não como cor', () => {
    expect(cn('text-meta', 'text-muted-foreground')).toBe(
      'text-meta text-muted-foreground',
    )
    expect(cn('text-sm', 'text-meta')).toBe('text-meta')
  })

  it('deixa o raio da identidade vencer o raio da variante', () => {
    expect(cn('rounded-lg', 'rounded-botao')).toBe('rounded-botao')
  })

  it('ignora valores falsos', () => {
    const desativado = false
    expect(cn('px-2', desativado && 'py-1', undefined, null)).toBe('px-2')
  })
})
