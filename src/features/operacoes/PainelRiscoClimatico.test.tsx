import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PainelRiscoClimatico } from './PainelRiscoClimatico'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderComQuery(ui: React.ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}

describe('PainelRiscoClimatico', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('não renderiza nada quando tipo ou data estão vazios', () => {
    const { container } = renderComQuery(
      <PainelRiscoClimatico fieldId={100} type="" date="" />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('mostra condições favoráveis quando safe é true', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ availability: 'AVAILABLE', safe: true, reason: null, risks: [], forecast: null }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="FERTILIZING" date="2026-08-20" />)

    expect(
      await screen.findByText('Condições favoráveis para esta operação.'),
    ).toBeInTheDocument()
  })

  it('lista cada risco em uma linha quando não é seguro', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({
        availability: 'AVAILABLE',
        safe: false,
        reason: null,
        risks: [
          { level: 'HIGH', message: 'Vento acima de 10 km/h prejudica a deriva.' },
          { level: 'MEDIUM', message: 'Umidade baixa reduz a eficácia.' },
        ],
        forecast: {
          windSpeedKmh: 15,
          precipitationMm: 0,
          precipitationProbabilityPercent: 5,
          humidityPercent: 42,
          maxTemperatureCelsius: 31,
          minTemperatureCelsius: 19,
        },
      }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="SPRAYING" date="2026-08-20" />)

    expect(
      await screen.findByText('Vento acima de 10 km/h prejudica a deriva.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Umidade baixa reduz a eficácia.')).toBeInTheDocument()
    expect(screen.getByText(/Vento 15 km\/h/)).toBeInTheDocument()
  })

  it('mostra o motivo quando a previsão está indisponível, sem tratar como seguro', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({
        availability: 'UNAVAILABLE',
        safe: false,
        reason: 'Não foi possível localizar a fazenda.',
        risks: [],
        forecast: null,
      }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="PLANTING" date="2026-08-20" />)

    expect(
      await screen.findByText('Não foi possível localizar a fazenda.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Condições favoráveis para esta operação.')).not.toBeInTheDocument()
  })
})
