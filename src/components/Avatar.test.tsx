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

  it('dá SEMPRE a mesma cor ao mesmo nome', () => {
    const a = renderizar('Agropecuária Santa Clara Ltda').className
    const b = renderizar('Agropecuária Santa Clara Ltda').className
    expect(a).toBe(b)
  })

  it('espalha os nomes pela paleta em vez de agrupar', () => {
    /*
     * Soma simples de códigos punha 3 de cada 4 produtores na mesma cor —
     * nomes brasileiros compartilham muitas letras. Com 12 nomes reais da
     * base de exemplo, o esperado é usar boa parte das 6 cores.
     */
    const nomes = [
      'João Batista Moreira',
      'Agropecuária Santa Clara Ltda',
      'Maria Aparecida Nunes',
      'Carlos Eduardo Prado',
      'Fazendas Alvorada S/A',
      'Sebastião Ferreira Lima',
      'Rural Boa Esperança ME',
      'Ana Paula Rezende',
      'Irmãos Camargo Agrícola',
      'Roberto Nogueira Filho',
      'Vale Verde Agronegócios',
      'Luiz Henrique Barbosa',
    ]
    const cores = new Set(
      nomes.map((n) => renderizar(n).className.match(/bg-op-[a-z]+/)?.[0]),
    )
    expect(cores.size).toBeGreaterThanOrEqual(4)
  })
})
