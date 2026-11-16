import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { LocalizacaoCard } from './LocalizacaoCard'
import type { Fazenda } from '@/api/tipos'

/*
 * Mesmo motivo dos outros testes desta feature: react-leaflet monta um mapa
 * Leaflet real por baixo (dimensões via getBoundingClientRect, que o jsdom
 * não calcula) e TileLayer/Marker exigem o LeafletContext do MapContainer
 * real. Aqui interessa o CARD -- badge, coordenada, botão, estado vazio --
 * não os internos do mapa.
 */
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { readonly children?: ReactNode }) => (
    <div>{children}</div>
  ),
  TileLayer: () => null,
  Marker: () => null,
  useMap: () => ({ setView: vi.fn(), panTo: vi.fn() }),
  useMapEvents: () => null,
}))

const fazendaBase: Fazenda = {
  id: 1,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Rio Verde',
  state: 'GO',
  fieldCount: 2,
  latitude: null,
  longitude: null,
}

describe('LocalizacaoCard', () => {
  it('sem coordenada, explica que a fazenda ainda nao foi localizada', () => {
    render(<LocalizacaoCard fazenda={fazendaBase} aoEditar={vi.fn()} />)

    expect(
      screen.getByText('Esta fazenda ainda não foi localizada no mapa.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /marcar localização/i }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/localização definida/i)).not.toBeInTheDocument()
  })

  it('com coordenada, mostra o status, a previa do mapa e a coordenada formatada', async () => {
    render(
      <LocalizacaoCard
        fazenda={{ ...fazendaBase, latitude: -16.600091, longitude: -49.272974 }}
        aoEditar={vi.fn()}
      />,
    )

    expect(screen.getByText('Localização definida')).toBeInTheDocument()
    expect(screen.getByText('Latitude').nextSibling).toHaveTextContent('-16,600091')
    expect(screen.getByText('Longitude').nextSibling).toHaveTextContent('-49,272974')
    // O mapa (Leaflet) é carregado sob demanda: chega depois do resto do cartão.
    expect(
      await screen.findByRole('img', { name: /prévia da localização/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /editar localização/i }),
    ).toBeInTheDocument()
  })

  it('sempre formata a coordenada com 6 casas, mesmo quando o valor tem menos', () => {
    // Coordenada vinda do backend como -16.6 precisa aparecer -16.600000 --
    // largura estável na coluna evita o texto "pular" ao reeditar.
    render(
      <LocalizacaoCard
        fazenda={{ ...fazendaBase, latitude: -16.6, longitude: -49 }}
        aoEditar={vi.fn()}
      />,
    )

    expect(screen.getByText('Latitude').nextSibling).toHaveTextContent('-16,600000')
    expect(screen.getByText('Longitude').nextSibling).toHaveTextContent('-49,000000')
  })

  it('clicar no botao pede a edicao da localizacao', async () => {
    const aoEditar = vi.fn()
    render(<LocalizacaoCard fazenda={fazendaBase} aoEditar={aoEditar} />)

    await userEvent.click(screen.getByRole('button', { name: /marcar localização/i }))

    expect(aoEditar).toHaveBeenCalledOnce()
  })
})
