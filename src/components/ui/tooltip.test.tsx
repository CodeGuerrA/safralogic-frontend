import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip'

describe('Tooltip (dica)', () => {
  it('mostra o nome quando o item recebe foco pelo teclado e some com Esc', async () => {
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger aria-label="Fazendas">F</TooltipTrigger>
          <TooltipContent>Fazendas</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )

    await user.tab()
    expect(screen.getByRole('button', { name: 'Fazendas' })).toHaveFocus()
    expect(screen.getByRole('tooltip')).toHaveTextContent('Fazendas')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
