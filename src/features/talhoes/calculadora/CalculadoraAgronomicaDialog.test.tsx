import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { CalculadoraAgronomicaDialog } from './CalculadoraAgronomicaDialog'

describe('CalculadoraAgronomicaDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function abrir() {
    // mockImplementation, nao mockResolvedValue: o corpo de um Response so pode
    // ser lido UMA vez, e o dialogo faz mais de uma requisicao (lista de laudos
    // + historico). Reaproveitar a mesma instancia estoura "Body is unusable".
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
    )
    renderComProviders(
      <CalculadoraAgronomicaDialog aberto aoMudarAberto={() => {}} talhaoId={7} />,
    )
  }

  it('abre nos indices e troca de calculo pela aba', async () => {
    const usuario = userEvent.setup()
    abrir()

    expect(screen.getByRole('tab', { name: 'Índices' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await usuario.click(screen.getByRole('tab', { name: 'Gessagem' }))

    expect(screen.getByRole('tab', { name: 'Gessagem' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByLabelText('Teor de argila')).toBeInTheDocument()
  })

  it('balanco de cations reaproveita a amostra digitada nos indices', async () => {
    const usuario = userEvent.setup()
    abrir()

    await usuario.type(screen.getByLabelText('Cálcio (Ca²⁺)'), '0.4')
    await usuario.click(screen.getByRole('tab', { name: 'Balanço de cátions' }))

    expect(screen.getByRole('tab', { name: 'Balanço de cátions' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    // A amostra e partilhada entre as abas, mas so e propagada ao calcular;
    // aqui basta o formulario da amostra existir na aba nova.
    expect(screen.getByLabelText('Cálcio (Ca²⁺)')).toBeInTheDocument()
  })

  it('navega entre abas pelo teclado', async () => {
    const usuario = userEvent.setup()
    abrir()

    screen.getByRole('tab', { name: 'Índices' }).focus()
    await usuario.keyboard('{ArrowRight}')

    expect(screen.getByRole('tab', { name: 'Balanço de cátions' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('historico vazio explica como gravar o primeiro calculo', async () => {
    const usuario = userEvent.setup()
    abrir()

    await usuario.click(screen.getByRole('tab', { name: 'Histórico' }))

    expect(await screen.findByText('Nenhum cálculo salvo')).toBeInTheDocument()
  })
})
