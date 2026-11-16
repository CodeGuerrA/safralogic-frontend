import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { safra, simularTalhao } from './apiSimulada'
import { abrir, fotografarLinha, problemasDaTela } from './linhaApoio'

/*
 * Vigor da lavoura: o satélite lê um quadrado em volta do ponto, e a tela mostra o quadrado no mapa.
 * API simulada por interceptação (sem o modo demo). Roda nas 9 larguras do método do Carlos.
 * O ponto e os limites são os de um talhão genérico; o servidor é quem faz a conta do quadrado.
 */
const PONTO = { latitude: -13.45, longitude: -56.08 }
const AREA = {
  sideMeters: 50,
  south: -13.450225,
  west: -56.080232,
  north: -13.449775,
  east: -56.079768,
}

function observacoes() {
  return [
    ['2026-09-05', 0.31, 0.25, 'CLEAR', 32],
    ['2026-09-15', 0.12, 0.1, 'CLOUDY', 42],
    ['2026-09-25', 0.52, 0.44, 'CLEAR', 28],
    ['2026-10-05', 0.74, 0.62, 'CLEAR', 25],
    ['2026-10-15', 0.88, 0.75, 'CLEAR', 25],
    ['2026-10-25', 0.86, 0.73, 'CLEAR', 31],
  ].map(([date, ndvi, evi, quality, pixels]) => ({ date, ndvi, evi, quality, pixels }))
}

const SERIE = {
  availability: 'AVAILABLE',
  reason: null,
  source: { name: 'Sentinel-2 L2A', resolutionMeters: 10 },
  readingArea: AREA,
  current: {
    label: 'Safra Soja 2026/27',
    start: '2026-08-11',
    end: '2026-10-30',
    partial: false,
    scenesTotal: 6,
    scenesRead: 6,
    scenesFailed: 0,
    observations: observacoes(),
  },
  previous: null,
  generatedAt: '2026-10-30T12:00:00Z',
}

test.describe('vigor: quadrado lido pelo satélite', () => {
  test('mostra o mapa com o quadrado e a fonte com os pixels, sem estourar a largura', async ({
    page,
  }, info) => {
    await simularTalhao(page, [safra(3, 'Safra Soja 2026/27', 'ACTIVE')], {
      ponto: PONTO,
      vigor: SERIE,
    })
    await abrir(page, '/talhoes/100?aba=vigor')

    const mapa = page.getByRole('group', {
      name: 'Mapa do quadrado de 50 m que o satélite leu em volta do ponto do talhão.',
    })
    await expect(mapa).toBeVisible()
    // O Leaflet desenha o quadrado como um <path> dentro do mapa.
    await expect(mapa.locator('path.vigor-quadrado')).toHaveCount(1)
    await expect(mapa.locator('.leaflet-marker-icon')).toHaveCount(1)
    await expect(page.getByRole('link', { name: '© OpenStreetMap' })).toBeVisible()
    await expect(
      page.getByText(
        'Sentinel-2 L2A, média de 31 pixels de 10 m num quadrado de 50 m em volta do ponto',
      ),
    ).toBeVisible()

    // O quadrado cabe dentro do mapa, inteiro e com folga.
    const caixaDoMapa = await mapa.boundingBox()
    const caixaDoQuadrado = await mapa.locator('path.vigor-quadrado').boundingBox()
    expect(caixaDoMapa).not.toBeNull()
    expect(caixaDoQuadrado).not.toBeNull()
    expect(caixaDoQuadrado!.x).toBeGreaterThan(caixaDoMapa!.x)
    expect(caixaDoQuadrado!.x + caixaDoQuadrado!.width).toBeLessThan(
      caixaDoMapa!.x + caixaDoMapa!.width,
    )
    expect(caixaDoQuadrado!.y).toBeGreaterThan(caixaDoMapa!.y)
    expect(caixaDoQuadrado!.y + caixaDoQuadrado!.height).toBeLessThan(
      caixaDoMapa!.y + caixaDoMapa!.height,
    )

    // A suíte de responsividade: sem rolagem lateral, nada além da borda, alvos de 44 px abaixo de 1024.
    expect(await problemasDaTela(page)).toEqual([])
    await fotografarLinha(page, 'vigor', info)
  })

  test('acessibilidade: sem violação AA com o mapa na tela', async ({ page }) => {
    await simularTalhao(page, [safra(3, 'Safra Soja 2026/27', 'ACTIVE')], {
      ponto: PONTO,
      vigor: SERIE,
    })
    await abrir(page, '/talhoes/100?aba=vigor')
    await page.getByRole('group', { name: /Mapa do quadrado/ }).waitFor()

    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([])
  })

  test('sem ponto marcado: pede o ponto e não mostra mapa', async ({ page }) => {
    await simularTalhao(page, [safra(3, 'Safra Soja 2026/27', 'ACTIVE')])
    await abrir(page, '/talhoes/100?aba=vigor')

    await expect(
      page.getByRole('heading', { name: 'Marque o ponto do talhão no mapa' }),
    ).toBeVisible()
    await expect(page.getByRole('group', { name: /Mapa do quadrado/ })).toHaveCount(0)
  })
})
