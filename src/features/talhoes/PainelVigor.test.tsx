import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Talhao } from '@/api/tipos'
import { chavesDoVigor } from './data/vigor'
import { PainelVigor } from './PainelVigor'

// O Leaflet não monta no jsdom; o diálogo só abre sob clique e aqui não interessa o mapa.
vi.mock('./PontoDoTalhaoDialog', () => ({
  PontoDoTalhaoDialog: ({ aberto }: { readonly aberto: boolean }) =>
    aberto ? <div role="dialog">Marcar o ponto do talhão</div> : null,
}))

// O Leaflet não monta no jsdom: o mapa vira uma peça que só mostra o que o painel lhe passou.
vi.mock('./vigor/AreaLidaNoMapa', () => ({
  default: ({
    area,
    latitude,
    longitude,
  }: {
    readonly area: { south: number; west: number; north: number; east: number }
    readonly latitude: number
    readonly longitude: number
  }) => (
    <div
      data-testid="mapa-do-quadrado"
      data-limites={`${area.south},${area.west},${area.north},${area.east}`}
      data-ponto={`${latitude},${longitude}`}
    />
  ),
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
const AREA_LIDA = {
  sideMeters: 50,
  south: -13.450225,
  west: -56.080232,
  north: -13.449775,
  east: -56.079768,
}

function periodo(partial = false) {
  const observations = [
    { date: '2026-10-05', ndvi: 0.4, evi: 0.35, quality: 'CLEAR', pixels: 25 },
    { date: '2026-10-10', ndvi: 0.1, evi: 0.1, quality: 'CLOUDY', pixels: 25 },
    { date: '2026-10-15', ndvi: 0.9, evi: 0.8, quality: 'CLEAR', pixels: 25 },
    { date: '2026-10-20', ndvi: 0.9, evi: 0.8, quality: 'CLEAR', pixels: 25 },
    { date: '2026-10-25', ndvi: 0.72, evi: 0.6, quality: 'CLEAR', pixels: 25 },
    { date: '2026-10-30', ndvi: 0.72, evi: 0.6, quality: 'CLEAR', pixels: 25 },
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
    readingArea: AREA_LIDA,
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

    expect(await screen.findByText('Nenhuma imagem de satélite neste período')).toBeInTheDocument()
  })

  it('erro de rede: estado de erro com próxima ação', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({ message: 'x' }, 500))
    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByText('Não deu para carregar o vigor da lavoura')).toBeInTheDocument()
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

    expect(
      await screen.findByRole('button', { name: 'Editar ponto do talhão' }),
    ).toBeInTheDocument()
  })

  it('duas imagens no mesmo dia viram uma só, a sem nuvem', async () => {
    const observations = [
      { date: '2026-10-05', ndvi: 0.1, evi: 0.1, quality: 'CLOUDY', pixels: 25 },
      { date: '2026-10-05', ndvi: 0.8, evi: 0.7, quality: 'CLEAR', pixels: 25 },
    ]
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(resposta({ current: { ...periodo(), observations } })),
    )

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByText(/1 no período, 1 sem nuvem/)).toBeInTheDocument()
  })

  it('desenha o quadrado nos limites que o servidor mandou, em volta do ponto do talhão', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json(resposta({})))

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    const mapa = await screen.findByTestId('mapa-do-quadrado')
    expect(mapa).toHaveAttribute('data-limites', '-13.450225,-56.080232,-13.449775,-56.079768')
    expect(mapa).toHaveAttribute('data-ponto', '-13.45,-56.08')
    expect(
      screen.getByRole('group', {
        name: 'Mapa do quadrado de 50 m que o satélite leu em volta do ponto do talhão.',
      }),
    ).toBeInTheDocument()
  })

  it('a fonte diz quantos pixels entraram na média e o lado do quadrado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json(resposta({})))

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(
      await screen.findByText(
        'Sentinel-2 L2A, média de 25 pixels de 10 m num quadrado de 50 m em volta do ponto',
      ),
    ).toBeInTheDocument()
  })

  it('os pixels da fonte vêm da imagem mais recente sem nuvem, e muda junto com o dado', async () => {
    const observations = [
      { date: '2026-10-05', ndvi: 0.8, evi: 0.7, quality: 'CLEAR', pixels: 32 },
      { date: '2026-10-10', ndvi: 0.1, evi: 0.1, quality: 'CLOUDY', pixels: 42 },
    ]
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(
        resposta({
          readingArea: { ...AREA_LIDA, sideMeters: 35 },
          current: { ...periodo(), observations },
        }),
      ),
    )

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(
      await screen.findByText(/média de 32 pixels de 10 m num quadrado de 35 m em volta do ponto/),
    ).toBeInTheDocument()
  })

  it('resposta sem quadrado: não desenha mapa e mantém a fonte sem inventar o lado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json(resposta({ readingArea: null })),
    )

    renderComProviders(<PainelVigor talhao={COM_PONTO} />)

    expect(await screen.findByText('Sentinel-2 L2A, pixels de 10 m')).toBeInTheDocument()
    expect(screen.queryByTestId('mapa-do-quadrado')).not.toBeInTheDocument()
  })

  it('ponto novo salvo: o vigor do talhão é consultado de novo e o quadrado novo aparece', async () => {
    let chamadas = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      chamadas += 1
      return json(
        resposta({
          readingArea: chamadas === 1 ? AREA_LIDA : { ...AREA_LIDA, south: -13.5, north: -13.499 },
        }),
      )
    })
    const { queryClient } = renderComProviders(<PainelVigor talhao={COM_PONTO} />)
    expect((await screen.findByTestId('mapa-do-quadrado')).getAttribute('data-limites')).toContain(
      '-13.450225',
    )

    await queryClient.invalidateQueries({
      queryKey: chavesDoVigor.doTalhao(COM_PONTO.id),
    })

    await waitFor(() =>
      expect(screen.getByTestId('mapa-do-quadrado').getAttribute('data-limites')).toContain(
        '-13.5,',
      ),
    )
  })
})
