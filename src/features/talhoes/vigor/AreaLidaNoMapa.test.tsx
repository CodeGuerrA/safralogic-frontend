import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import AreaLidaNoMapa from './AreaLidaNoMapa'

// O Leaflet não monta no jsdom: as peças do react-leaflet viram marcadores que expõem as props recebidas.
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children, bounds }: { children: ReactNode; bounds: unknown }) => (
    <div data-testid="mapa" data-bounds={JSON.stringify(bounds)}>
      {children}
    </div>
  ),
  TileLayer: ({ attribution, referrerPolicy }: { attribution: string; referrerPolicy: string }) => (
    <div data-testid="tiles" data-attribution={attribution} data-referrer={referrerPolicy} />
  ),
  Rectangle: ({ bounds }: { bounds: unknown }) => (
    <div data-testid="quadrado" data-bounds={JSON.stringify(bounds)} />
  ),
  Marker: ({ position }: { position: unknown }) => (
    <div data-testid="ponto" data-position={JSON.stringify(position)} />
  ),
}))
vi.mock('@/features/fazendas/iconeLeaflet', () => ({}))

const AREA = {
  sideMeters: 50,
  south: -13.450225,
  west: -56.080232,
  north: -13.449775,
  east: -56.079768,
}
const LIMITES = [
  [-13.450225, -56.080232],
  [-13.449775, -56.079768],
]

describe('AreaLidaNoMapa', () => {
  it('o retângulo ocupa exatamente os limites da API, sem recalcular', () => {
    render(<AreaLidaNoMapa area={AREA} latitude={-13.45} longitude={-56.08} />)

    expect(JSON.parse(screen.getByTestId('quadrado').dataset.bounds ?? '')).toEqual(LIMITES)
    expect(JSON.parse(screen.getByTestId('mapa').dataset.bounds ?? '')).toEqual(LIMITES)
  })

  it('o marcador fica no ponto do talhão', () => {
    render(<AreaLidaNoMapa area={AREA} latitude={-13.45} longitude={-56.08} />)

    expect(JSON.parse(screen.getByTestId('ponto').dataset.position ?? '')).toEqual([-13.45, -56.08])
  })

  it('mantém a atribuição do OpenStreetMap, exigida pela licença', () => {
    render(<AreaLidaNoMapa area={AREA} latitude={-13.45} longitude={-56.08} />)

    expect(screen.getByTestId('tiles').dataset.attribution).toContain('OpenStreetMap')
  })

  it('pede os tiles com a origem como Referer, porque o app manda no-referrer e o OpenStreetMap bloqueia sem ele', () => {
    render(<AreaLidaNoMapa area={AREA} latitude={-13.45} longitude={-56.08} />)

    expect(screen.getByTestId('tiles').dataset.referrer).toBe('origin')
  })
})
