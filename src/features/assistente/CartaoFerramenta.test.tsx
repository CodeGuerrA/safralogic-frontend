import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CartaoFerramenta } from './CartaoFerramenta'

describe('CartaoFerramenta', () => {
  it('mostra o nome e o carregamento que vieram do evento', () => {
    render(
      <CartaoFerramenta
        ferramenta={{
          nome: 'updateFarm',
          estado: 'executando',
          rotulo: 'Edição de fazenda',
          carregando: 'Preparando a edição da fazenda…',
          icone: 'pencil',
        }}
      />,
    )
    expect(screen.getByText('Edição de fazenda')).toBeInTheDocument()
    expect(screen.getByText('Preparando a edição da fazenda…')).toBeInTheDocument()
    expect(screen.queryByText('updateFarm')).not.toBeInTheDocument()
  })

  it('sem nome no evento mostra "Consulta ao sistema", nunca o nome técnico', () => {
    const { container } = render(<CartaoFerramenta ferramenta={{ nome: 'updateFarm', estado: 'executando' }} />)
    expect(screen.getByText('Consulta ao sistema')).toBeInTheDocument()
    expect(screen.getByText('Consultando…')).toBeInTheDocument()
    expect(container.textContent).not.toContain('updateFarm')
  })

  it('concluída diz "Concluído" em texto', () => {
    render(<CartaoFerramenta ferramenta={{ nome: 'x', estado: 'concluida', rotulo: 'Consulta de talhões' }} />)
    expect(screen.getByText('Consulta de talhões')).toBeInTheDocument()
    expect(screen.getByText('Concluído')).toBeInTheDocument()
  })
})
