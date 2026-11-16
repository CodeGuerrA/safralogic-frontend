import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { LocalizacaoMapaPicker } from './LocalizacaoMapaPicker'

type ManipuladorClique = (e: { latlng: { lat: number; lng: number } }) => void

let cliqueCapturado: ManipuladorClique | null = null

/*
 * react-leaflet monta um mapa Leaflet de verdade por baixo (dimensões reais
 * via getBoundingClientRect, que o jsdom não calcula) e TileLayer/Marker
 * dependem do LeafletContext que só o MapContainer real provê — mockar só o
 * MapContainer não basta, ele quebra com "useLeafletContext() can only be
 * used in a descendant of <MapContainer>" porque os filhos ficam órfãos do
 * contexto. Este é um teste de smoke/acessibilidade do NOSSO componente, não
 * dos internos do react-leaflet — por isso todo o pacote é mockado.
 *
 * useMapEvents captura o handler de click passado por quem chamou o hook,
 * em vez de descartá-lo (`() => null`) -- precisa disso para o teste de
 * regressão abaixo poder disparar o clique manualmente e provar QUAL
 * componente registrou o listener.
 */
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { readonly children?: ReactNode }) => (
    <div data-testid="mapa-mock">{children}</div>
  ),
  TileLayer: () => null,
  Marker: () => null,
  useMap: () => ({ panTo: vi.fn() }),
  useMapEvents: (handlers: { click?: ManipuladorClique }) => {
    cliqueCapturado = handlers.click ?? null
    return null
  },
}))

describe('LocalizacaoMapaPicker', () => {
  afterEach(() => {
    cliqueCapturado = null
  })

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

  it('sem coordenada nenhuma, clicar no mapa ja chama aoMudarCoordenada', () => {
    // Regressão: o listener de clique vivia dentro do marcador arrastável,
    // que só existe depois que já há uma posição -- o primeiro clique (o
    // que cria o pino) nunca disparava.
    const aoMudarCoordenada = vi.fn()
    render(
      <LocalizacaoMapaPicker
        latitude={null}
        longitude={null}
        estadoUf="MT"
        aoMudarCoordenada={aoMudarCoordenada}
      />,
    )

    expect(cliqueCapturado).not.toBeNull()
    cliqueCapturado!({ latlng: { lat: -13.452134, lng: -56.089201 } })

    expect(aoMudarCoordenada).toHaveBeenCalledWith(-13.452134, -56.089201)
  })

  it('não pede a posição do aparelho quando usarPosicaoDoAparelho é falso', () => {
    const getCurrentPosition = vi.fn()
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
    render(
      <LocalizacaoMapaPicker
        latitude={null}
        longitude={null}
        estadoUf="MT"
        usarPosicaoDoAparelho={false}
        aoMudarCoordenada={vi.fn()}
      />,
    )
    expect(getCurrentPosition).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
