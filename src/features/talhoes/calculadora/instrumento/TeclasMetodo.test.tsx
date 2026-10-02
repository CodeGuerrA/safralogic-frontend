import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TeclasMetodo } from './TeclasMetodo'
import { METODOS } from './metodos'

describe('TeclasMetodo', () => {
  it('umaTeclaPorMetodo_comAAtivaMarcada', () => {
    render(<TeclasMetodo ativo="calagem" sugeridos={[]} aoEscolher={vi.fn()} />)

    const teclas = screen.getAllByRole('tab')
    expect(teclas).toHaveLength(METODOS.length)
    expect(screen.getByRole('tab', { name: /Calagem V%/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tab', { name: /Índices/ })).toHaveAttribute('tabindex', '-1')
  })

  /* O método da região vem dito em texto na própria tecla, não só por cor. */
  it('metodoDaRegiao_indicadoEmTextoNaTecla', () => {
    render(
      <TeclasMetodo ativo="indices" sugeridos={['calagem-smp']} aoEscolher={vi.fn()} />,
    )

    expect(
      screen.getByRole('tab', { name: /Calagem SMP.*método da região/ }),
    ).toBeInTheDocument()
  })

  it('setas_navegamEntreAsTeclasComoUmTablist', async () => {
    const aoEscolher = vi.fn()
    render(<TeclasMetodo ativo="indices" sugeridos={[]} aoEscolher={aoEscolher} />)

    screen.getByRole('tab', { name: /Índices/ }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(aoEscolher).toHaveBeenLastCalledWith('balanco')

    await userEvent.keyboard('{End}')
    expect(aoEscolher).toHaveBeenLastCalledWith(METODOS[METODOS.length - 1]!.id)
  })

  it('clique_escolheOMetodo', async () => {
    const aoEscolher = vi.fn()
    render(<TeclasMetodo ativo="indices" sugeridos={[]} aoEscolher={aoEscolher} />)

    await userEvent.click(screen.getByRole('tab', { name: /Gesso/ }))

    expect(aoEscolher).toHaveBeenCalledWith('gessagem')
  })
})
