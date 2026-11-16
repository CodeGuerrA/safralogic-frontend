import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FinalizarOperacaoDialog } from './FinalizarOperacaoDialog'

function abrir() {
  render(
    <FinalizarOperacaoDialog
      rotuloOperacao="Pulverização"
      enviando={false}
      erro={null}
      aoConfirmar={vi.fn()}
      aoFechar={vi.fn()}
    />,
  )
  return userEvent.setup()
}

describe('FinalizarOperacaoDialog em etapas', () => {
  it('tem a seção do relato e o rodapé diz o que falta', async () => {
    const usuario = abrir()

    expect(screen.getByRole('region', { name: 'Relato' })).toBeInTheDocument()
    expect(
      screen.getByText('Falta 1 item para finalizar.'),
    ).toBeInTheDocument()

    await usuario.type(
      screen.getByLabelText('O que foi feito'),
      'Aplicado em toda a área',
    )

    expect(screen.getByText('Tudo pronto para finalizar.')).toBeInTheDocument()
  })

  it('o resumo mostra o relato digitado', async () => {
    const usuario = abrir()
    const resumo = screen.getByRole('complementary', { name: 'Resumo da operação' })
    expect(within(resumo).getByText('Pulverização')).toBeInTheDocument()

    await usuario.type(
      screen.getByLabelText('O que foi feito'),
      'Aplicado em toda a área',
    )

    expect(within(resumo).getByText('Aplicado em toda a área')).toBeInTheDocument()
  })
})
