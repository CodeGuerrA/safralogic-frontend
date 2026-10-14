import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Avatar } from './Avatar'

function renderizar(nome: string) {
  const { container } = render(<Avatar nome={nome} />)
  return container.firstElementChild as HTMLElement
}

describe('Avatar', () => {
  it('usa a primeira e a última inicial', () => {
    expect(renderizar('João Batista Moreira').textContent).toBe('JM')
  })

  it('usa uma só letra quando o nome tem uma palavra', () => {
    expect(renderizar('Alvorada').textContent).toBe('A')
  })

  it('não quebra com nome vazio', () => {
    expect(renderizar('   ').textContent).toBe('?')
  })

  it('é neutro: nenhuma cor de operação (texto branco sobre elas reprovava no AA)', () => {
    const classe = renderizar('Agropecuária Santa Clara Ltda').className
    expect(classe).not.toMatch(/bg-op-|text-white/)
    expect(classe).toContain('bg-muted')
  })
})
