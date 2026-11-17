import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { JanelaPlantio } from '@/api/tipos'
import { janela } from './fixtures'
import { AvisoJanelaPlantio } from './AvisoJanelaPlantio'

function simular(resposta: JanelaPlantio) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(resposta), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

function renderizar(type: string, date: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <AvisoJanelaPlantio fieldId={7} type={type} date={date} />
    </QueryClientProvider>,
  )
}

describe('AvisoJanelaPlantio', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('avisa quando o plantio cai fora da janela e diz os meses indicados', async () => {
    simular(janela())
    renderizar('PLANTING', '2026-02-10')

    expect(
      await screen.findByText('Fora da janela de plantio do ZARC.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/os meses indicados são outubro a novembro/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Você pode agendar assim mesmo/)).toBeInTheDocument()
  })

  it('não avisa quando a data está dentro da janela', async () => {
    const busca = simular(janela())
    renderizar('PLANTING', '2026-10-15')

    await waitFor(() => expect(busca).toHaveBeenCalled())
    expect(
      screen.queryByText('Fora da janela de plantio do ZARC.'),
    ).not.toBeInTheDocument()
  })

  it('outra operação não consulta nem avisa', () => {
    const busca = simular(janela())
    const { container } = renderizar('SPRAYING', '2026-02-10')

    expect(container).toBeEmptyDOMElement()
    expect(busca).not.toHaveBeenCalled()
  })

  it('sem janela disponível não avisa nada: não finge saber', async () => {
    const busca = simular(janela({ status: 'SOIL_DATA_MISSING', crops: [] }))
    const { container } = renderizar('PLANTING', '2026-02-10')

    await waitFor(() => expect(busca).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it('solo sem indicação no ZARC também não avisa nada', async () => {
    const busca = simular(
      janela({ status: 'SOIL_NOT_ZONABLE', crops: [], soilOptions: [] }),
    )
    const { container } = renderizar('PLANTING', '2026-02-10')

    await waitFor(() => expect(busca).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})
