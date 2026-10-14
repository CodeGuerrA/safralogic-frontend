import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { renderComProviders } from '@/test/render'
import { LocalizacaoDialog } from './LocalizacaoDialog'
import * as recursos from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { readonly children?: ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Marker: () => null,
  useMap: () => ({ panTo: vi.fn() }),
  useMapEvents: () => null,
}))

const fazenda: Fazenda = {
  id: 1,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Uberlândia',
  state: 'MG',
  fieldCount: 0,
  latitude: null,
  longitude: null,
}

describe('LocalizacaoDialog', () => {
  it('salva a coordenada digitada manualmente nos inputs', async () => {
    const fazendaComLocalizacao = { ...fazenda, latitude: -13.452134, longitude: -56.089201 }
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockResolvedValue(fazendaComLocalizacao)
    const aoSalvar = vi.fn()
    const user = userEvent.setup()

    renderComProviders(
      <LocalizacaoDialog aberto aoMudarAberto={vi.fn()} fazenda={fazenda} aoSalvar={aoSalvar} />,
    )

    // user.type() perde o sinal de "-" em input[type=number] (issue conhecida
    // do @testing-library/user-event #336, ainda sem fix na v14 instalada
    // aqui) -- click + paste digita o valor como evento atomico, contornando
    // o bug, e ainda modela uma interacao real (colar coordenada do GPS/CAR).
    await user.click(screen.getByLabelText(/latitude/i))
    await user.paste('-13.452134')
    await user.click(screen.getByLabelText(/longitude/i))
    await user.paste('-56.089201')
    await user.click(screen.getByRole('button', { name: /salvar localização/i }))

    await waitFor(() =>
      expect(recursos.atualizarLocalizacaoFazenda).toHaveBeenCalledWith(1, {
        latitude: -13.452134,
        longitude: -56.089201,
      }),
    )
    expect(aoSalvar).toHaveBeenCalledWith(fazendaComLocalizacao)
  })

  it('mostra o erro da API sem fechar o dialogo', async () => {
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockRejectedValue(
      new Error('Não foi possível salvar a localização.'),
    )
    const aoMudarAberto = vi.fn()
    const user = userEvent.setup()

    renderComProviders(
      <LocalizacaoDialog aberto aoMudarAberto={aoMudarAberto} fazenda={fazenda} aoSalvar={vi.fn()} />,
    )

    // user.type() perde o sinal de "-" em input[type=number] (issue conhecida
    // do @testing-library/user-event #336, ainda sem fix na v14 instalada
    // aqui) -- click + paste digita o valor como evento atomico, contornando
    // o bug, e ainda modela uma interacao real (colar coordenada do GPS/CAR).
    await user.click(screen.getByLabelText(/latitude/i))
    await user.paste('-13.452134')
    await user.click(screen.getByLabelText(/longitude/i))
    await user.paste('-56.089201')
    await user.click(screen.getByRole('button', { name: /salvar localização/i }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível salvar a localização.'),
    )
    expect(aoMudarAberto).not.toHaveBeenCalledWith(false)
  })

  it('mexer na coordenada e apertar Esc pergunta antes de descartar', async () => {
    const aoMudarAberto = vi.fn()
    const user = userEvent.setup()
    renderComProviders(
      <LocalizacaoDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        fazenda={fazenda}
        aoSalvar={vi.fn()}
      />,
    )
    expect(
      screen.getByRole('dialog', { name: 'Marcar a localização da fazenda' }),
    ).toBeInTheDocument()

    await user.click(screen.getByLabelText(/latitude/i))
    await user.paste('-13.45')
    await user.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar a localização?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })
})
