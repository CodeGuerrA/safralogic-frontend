import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PrevisaoDoTempo } from './PrevisaoDoTempo'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** 16 dias a partir de 17/11/2026 (terça); o vento do 2º dia vem nulo. */
function previsao(overrides: Record<string, unknown> = {}) {
  const dias = Array.from({ length: 16 }, (_, i) => ({
    date: `2026-11-${String(17 + i).padStart(2, '0')}`.replace(
      /2026-11-(3[1-9]|[4-9]\d)/,
      (_, d: string) => `2026-12-${String(Number(d) - 30).padStart(2, '0')}`,
    ),
    windSpeedKmh: i === 1 ? null : 12,
    precipitationMm: 2.5,
    precipitationProbabilityPercent: 60,
    humidityPercent: 78,
    maxTemperatureCelsius: 29,
    minTemperatureCelsius: 18,
  }))
  return {
    farmId: 10,
    availability: 'AVAILABLE',
    fetchedAt: '2026-11-16T14:30:00Z',
    reason: null,
    days: dias,
    ...overrides,
  }
}

describe('PrevisaoDoTempo', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mostra esqueleto enquanto carrega', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => {}))
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    expect(screen.getByRole('status', { name: 'Carregando a previsão' })).toBeInTheDocument()
    // A atribuição vale em qualquer estado.
    expect(screen.getByRole('link', { name: 'Open-Meteo' })).toBeInTheDocument()
  })

  it('disponível: uma linha por dia, o dia escrito e as medidas com unidade', async () => {
    const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(previsao()))
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    const tabela = await screen.findByRole('table', { name: /Previsão do tempo/ })
    expect(String(espiao.mock.calls[0]![0])).toContain('/weather/farms/10/forecast')

    // 16 linhas de dia + a de cabeçalho + a do grupo.
    expect(within(tabela).getAllByRole('row')).toHaveLength(18)
    const terca = within(tabela).getByRole('rowheader', { name: /ter\.?, 17\/11/ })
    const linha = terca.closest('tr')!
    expect(within(linha).getByText('2,5 mm, 60%')).toBeInTheDocument()
    expect(within(linha).getByText('18 / 29 °C')).toBeInTheDocument()
    expect(within(linha).getByText('12 km/h')).toBeInTheDocument()
    expect(within(linha).getByText('78%')).toBeInTheDocument()
    expect(screen.getByText(/Atualizado às \d{2}:\d{2}/)).toBeInTheDocument()
  })

  it('marca em texto os dias 8 a 16 como menos confiáveis', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(previsao()))
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    const grupo = await screen.findByRole('columnheader', {
      name: 'Dias 8 a 16: menos confiável',
    })
    const linhas = within(screen.getByRole('table')).getAllByRole('row')
    // A faixa vem depois do 7º dia: cabeçalho + 7 dias + faixa.
    expect(linhas[8]).toContainElement(grupo)
  })

  it('valor nulo vira traço com "sem dado" para o leitor de tela', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(previsao()))
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    await screen.findByRole('table')
    const semDado = screen.getAllByRole('img', { name: 'sem dado' })
    expect(semDado).toHaveLength(1)
    expect(semDado[0]).toHaveTextContent('—')
  })

  it('traz a atribuição obrigatória do Open-Meteo, com link', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(previsao()))
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    await screen.findByRole('table')
    expect(screen.getByText(/Dados:/)).toHaveTextContent('Dados: Open-Meteo, licença CC BY 4.0')
    expect(screen.getByRole('link', { name: 'Open-Meteo' })).toHaveAttribute(
      'href',
      'https://open-meteo.com',
    )
  })

  it('indisponível: mostra o motivo e tenta de novo', async () => {
    const espiao = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        json(
          previsao({
            availability: 'UNAVAILABLE',
            reason: 'A fazenda não tem localização cadastrada.',
            days: [],
          }),
        ),
      )
      .mockResolvedValue(json(previsao()))
    const usuario = userEvent.setup()
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    expect(
      await screen.findByText('A fazenda não tem localização cadastrada.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open-Meteo' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: /Tentar de novo/ }))

    expect(await screen.findByRole('table')).toBeInTheDocument()
    await waitFor(() => expect(espiao).toHaveBeenCalledTimes(2))
  })

  it('erro de rede oferece tentar de novo', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    expect(
      await screen.findByText('Não deu para carregar a previsão', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tentar de novo/ })).toBeInTheDocument()
  })

  it('disponível mas sem nenhum dia: explica e oferece tentar de novo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(previsao({ days: [] })))
    renderComProviders(<PrevisaoDoTempo fazendaId={10} />)

    expect(
      await screen.findByText('Sem dias de previsão para esta fazenda'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tentar de novo/ })).toBeInTheDocument()
  })
})
