import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { LocalizacaoMapaPicker } from './LocalizacaoMapaPicker'

/*
 * react-leaflet monta um mapa Leaflet de verdade por baixo (dimensões reais
 * via getBoundingClientRect, que o jsdom não calcula) e TileLayer/Marker
 * dependem do LeafletContext que só o MapContainer real provê — mockar só o
 * MapContainer não basta, ele quebra com "useLeafletContext() can only be
 * used in a descendant of <MapContainer>" porque os filhos ficam órfãos do
 * contexto. Este é um teste de smoke/acessibilidade do NOSSO componente, não
 * dos internos do react-leaflet — por isso todo o pacote é mockado.
 */
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { readonly children?: ReactNode }) => (
    <div data-testid="mapa-mock">{children}</div>
  ),
  TileLayer: () => null,
  Marker: () => null,
  useMap: () => ({ panTo: vi.fn() }),
  useMapEvents: () => null,
}))

describe('LocalizacaoMapaPicker', () => {
  it('renderiza o container do mapa', () => {
    render(
      <LocalizacaoMapaPicker
        latitude={null}
        longitude={null}
        estadoUf="MT"
        aoMudarCoordenada={vi.fn()}
      />,
    )
    expect(screen.getByTestId('mapa-mock')).toBeInTheDocument()
  })

  it('tem rotulo acessivel explicando a interacao', () => {
    render(
      <LocalizacaoMapaPicker
        latitude={-13.452134}
        longitude={-56.089201}
        estadoUf="MT"
        aoMudarCoordenada={vi.fn()}
      />,
    )
    expect(
      screen.getByLabelText(/mapa para marcar a localização da fazenda/i),
    ).toBeInTheDocument()
  })
})
