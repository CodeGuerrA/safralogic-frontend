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
      json({ availability: 'AVAILABLE', safe: true, rulesApplied: true, reason: null, risks: [], forecast: null }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="SPRAYING" date="2026-08-20" />)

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

  it('tipo sem regra: avisa em texto neutro e nunca diz favorável', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({
        availability: 'AVAILABLE',
        safe: false,
        rulesApplied: false,
        reason: null,
        risks: [],
        forecast: null,
      }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="FERTILIZING" date="2026-08-20" />)

    expect(
      await screen.findByText('Sem regra de clima para este tipo de operação.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Condições favoráveis para esta operação.')).not.toBeInTheDocument()
  })

  it('credita a Open-Meteo com link focável', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ availability: 'AVAILABLE', safe: true, rulesApplied: true, reason: null, risks: [], forecast: null }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="SPRAYING" date="2026-08-20" />)

    const link = await screen.findByRole('link', { name: 'Open-Meteo' })
    expect(link).toHaveAttribute('href', 'https://open-meteo.com')
    expect(screen.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by/4.0/',
    )
  })

  it('a atribuição fica fora da região viva, para o leitor de tela não relê-la a cada troca', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ availability: 'AVAILABLE', safe: true, rulesApplied: true, reason: null, risks: [], forecast: null }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="SPRAYING" date="2026-08-20" />)

    await screen.findByText('Condições favoráveis para esta operação.')
    const link = screen.getByRole('link', { name: 'Open-Meteo' })
    const regiaoViva = screen.getByRole('status')
    expect(regiaoViva).not.toContainElement(link)
  })

  it('separa vento, chuva e umidade por vírgula, sem ponto médio', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({
        availability: 'AVAILABLE',
        safe: true,
        rulesApplied: true,
        reason: null,
        risks: [],
        forecast: {
          windSpeedKmh: 8,
          precipitationMm: 0,
          precipitationProbabilityPercent: 5,
          humidityPercent: 60,
          maxTemperatureCelsius: 30,
          minTemperatureCelsius: 20,
        },
      }),
    )
    renderComQuery(<PainelRiscoClimatico fieldId={100} type="SPRAYING" date="2026-08-20" />)

    const linha = await screen.findByText(/Vento 8 km\/h/)
    expect(linha.textContent).not.toContain('·')
    expect(linha).toHaveTextContent('Vento 8 km/h, chuva 0 mm, umidade 60%, 20–30°C')
  })
})
