import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from './sheet'

function Gaveta({ lado }: { readonly lado?: 'esquerda' | 'direita' }) {
  return (
    <Sheet>
      <SheetTrigger>Abrir menu</SheetTrigger>
      <SheetContent lado={lado}>
        <SheetTitle>Menu</SheetTitle>
        <SheetDescription>Navegação principal</SheetDescription>
        <a href="#produtores">Produtores</a>
      </SheetContent>
    </Sheet>
  )
}

describe('Sheet (gaveta)', () => {
  it('abre pelo gatilho e fecha com Esc devolvendo o foco a quem abriu', async () => {
    const user = userEvent.setup()
    render(<Gaveta />)

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }))
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveFocus()
  })

  it('fecha pelo botão "Fechar"', async () => {
    const user = userEvent.setup()
    render(<Gaveta />)

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }))
    await user.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('entra pelo lado pedido', async () => {
    const user = userEvent.setup()
    render(<Gaveta lado="direita" />)

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }))
    expect(screen.getByRole('dialog')).toHaveStyle({ '--gaveta-origem': '100%' })
  })
})
