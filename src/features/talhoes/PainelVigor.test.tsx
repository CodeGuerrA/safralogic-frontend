import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Talhao } from '@/api/tipos'
import { PainelVigor } from './PainelVigor'

// O Leaflet não monta no jsdom; o diálogo só abre sob clique e aqui não interessa o mapa.
vi.mock('./PontoDoTalhaoDialog', () => ({
  PontoDoTalhaoDialog: ({ aberto }: { readonly aberto: boolean }) =>
    aberto ? <div role="dialog">Marcar o ponto do talhão</div> : null,
}))

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const COM_PONTO: Talhao = {
  id: 7,
  farmId: 1,
  name: 'Talhão 7',
  area: 50,
  crop: 'Soja',
  soilType: 'Argiloso',
  latitude: -13.45,
  longitude: -56.08,
}
const SEM_PONTO: Talhao = { ...COM_PONTO, latitude: null, longitude: null }

const FONTE = { name: 'Sentinel-2 L2A', resolutionMeters: 10 }

function periodo(partial = false) {
  const observations = [
    { date: '2026-10-05', ndvi: 0.4, evi: 0.35, quality: 'CLEAR' },
    { date: '2026-10-10', ndvi: 0.1, evi: 0.1, quality: 'CLOUDY' },
    { date: '2026-10-15', ndvi: 0.9, evi: 0.8, quality: 'CLEAR' },
    { date: '2026-10-20', ndvi: 0.9, evi: 0.8, quality: 'CLEAR' },
    { date: '2026-10-25', ndvi: 0.72, evi: 0.6, quality: 'CLEAR' },
    { date: '2026-10-30', ndvi: 0.72, evi: 0.6, quality: 'CLEAR' },
  ]
  return {
    label: 'Soja 2026/27',
    start: '2026-10-01',
    end: '2026-11-16',
    partial,
    scenesTotal: observations.length,
    scenesRead: partial ? 3 : observations.length,
    scenesFailed: 0,
    observations,
  }
}

function resposta(sobras: Record<string, unknown>) {
  return {
    availability: 'AVAILABLE',
    reason: null,
    source: FONTE,
    current: periodo(),
    previous: null,
    generatedAt: '2026-11-16T12:00:00Z',
    ...sobras,
  }
}

describe('PainelVigor', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sem ponto do talhão, pede para marcar e nem consulta o servidor', async () => {
    const busca = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({}))

    renderComProviders(<PainelVigor talhao={SEM_PONTO} />)

    expect(
      await screen.findByRole('heading', { name: 'Marque o ponto do talhão no mapa' }),
    ).toBeInTheDocument()
    expect(busca).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Marcar ponto no mapa' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('mostra a frase que o gráfico responde, o gráfico com título e a tabela alternativa', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json(resposta({})))

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(
      await screen.findByText('Queda de 20% nas últimas 2 imagens, de 0,90 para 0,72', {
        selector: 'p',
      }),
    ).toBeInTheDocument()
    // Gráfico acessível: imagem com nome e descrição em texto.
    const grafico = screen.getByRole('img', { name: /Queda de 20%/ })
    expect(within(grafico).getByText(/6 imagens no período, 5 sem nuvem/)).toBeInTheDocument()
    // Tabela com os mesmos valores, com a situação escrita (cor nunca sozinha).
    expect(screen.getByRole('table', { hidden: true })).toBeInTheDocument()
    expect(screen.getAllByText('Nuvem ou sombra', { exact: true })).not.toHaveLength(0)
  })

  it('alterna entre NDVI e EVI', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json(resposta({})))
    renderComProviders(<PainelVigor talhao={COM_PONTO} />)
    await screen.findByText(/Queda de 20%/, { selector: 'p' })

    await userEvent.click(screen.getByRole('button', { name: 'EVI' }))

    expect(screen.getByRole('button', { name: 'EVI' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(/Queda de 25%/, { selector: 'p' })).toBeInTheDocument()
  })

  it('avisa quando as imagens ainda estão sendo lidas', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(resposta({ current: periodo(true) })),
    )
    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Lendo as imagens do satélite: 3 de 6',
    )
  })

  it('função desligada: mensagem clara para o administrador', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(resposta({ availability: 'DISABLED', current: null })),
    )
    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(
      await screen.findByText(/Peça ao administrador do sistema para ligá-la/),
    ).toBeInTheDocument()
  })

  it('satélite fora do ar: oferece tentar de novo, sem dizer que não há imagens', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(resposta({ availability: 'UNAVAILABLE', current: null })),
    )
    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByText('O satélite não respondeu agora')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })

  it('período sem imagem: diz o intervalo', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(
        resposta({
          current: { ...periodo(), observations: [], scenesTotal: 0, scenesRead: 0 },
        }),
      ),
    )
    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(
      await screen.findByText('Nenhuma imagem de satélite neste período'),
    ).toBeInTheDocument()
  })

  it('erro de rede: estado de erro com próxima ação', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({ message: 'x' }, 500))
    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(
      await screen.findByText('Não deu para carregar o vigor da lavoura'),
    ).toBeInTheDocument()
  })

  it('parcial sem nenhuma imagem lida ainda: diz que está lendo, nunca "sem imagem"', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(
        resposta({
          current: { ...periodo(true), observations: [], scenesRead: 0 },
        }),
      ),
    )

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByText(/Lendo as imagens do satélite: 0 de 6/)).toBeInTheDocument()
    expect(screen.queryByText('Nenhuma imagem de satélite neste período')).not.toBeInTheDocument()
  })

  it('satélite fora do ar e período vazio ainda deixam editar o ponto', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(resposta({ availability: 'UNAVAILABLE', current: null })),
    )

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByRole('button', { name: 'Editar ponto do talhão' })).toBeInTheDocument()
  })

  it('duas imagens no mesmo dia viram uma só, a sem nuvem', async () => {
    const observations = [
      { date: '2026-10-05', ndvi: 0.1, evi: 0.1, quality: 'CLOUDY' },
      { date: '2026-10-05', ndvi: 0.8, evi: 0.7, quality: 'CLEAR' },
    ]
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(resposta({ current: { ...periodo(), observations } })),
    )

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByText(/1 no período, 1 sem nuvem/)).toBeInTheDocument()
  })
})
