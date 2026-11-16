import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { Fazenda, Talhao } from '@/api/tipos'
import { PontoDoTalhaoDialog } from './PontoDoTalhaoDialog'

interface PropsDoMapa {
  latitude: number | null
  longitude: number | null
  centroInicial?: readonly [number, number]
  usarPosicaoDoAparelho?: boolean
}
let propsDoMapa: PropsDoMapa | null = null

vi.mock('@/features/fazendas/LocalizacaoMapaPicker', () => ({
  LocalizacaoMapaPicker: (props: PropsDoMapa) => {
    propsDoMapa = props
    return <div data-testid="mapa-mock" />
  },
}))

const talhaoSemPonto = { id: 5, name: 'Talhão Norte' } as Talhao
const talhaoComPonto = { ...talhaoSemPonto, latitude: -13.45, longitude: -56.08 } as Talhao
const fazendaLocalizada = { id: 2, state: 'MT', latitude: -13.0, longitude: -56.0 } as Fazenda
const fazendaSemCoordenada = { id: 2, state: 'MT', latitude: null, longitude: null } as Fazenda

function abrir(talhao: Talhao, fazenda?: Fazenda) {
  propsDoMapa = null
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PontoDoTalhaoDialog
        aberto
        aoMudarAberto={vi.fn()}
        talhao={talhao}
        fazenda={fazenda}
        aoSalvar={vi.fn()}
      />
    </QueryClientProvider>,
  )
}

describe('PontoDoTalhaoDialog: onde o mapa abre', () => {
  it('talhão sem ponto abre na fazenda, sem pino e sem pedir a posição do aparelho', async () => {
    abrir(talhaoSemPonto, fazendaLocalizada)

    await screen.findByTestId('mapa-mock')
    expect(propsDoMapa?.centroInicial).toEqual([-13.0, -56.0])
    expect(propsDoMapa?.latitude).toBeNull()
    expect(propsDoMapa?.longitude).toBeNull()
    expect(propsDoMapa?.usarPosicaoDoAparelho).toBe(false)
    expect(screen.queryByText(/Fazenda sem localização/)).not.toBeInTheDocument()
  })

  it('talhão com ponto abre no ponto', async () => {
    abrir(talhaoComPonto, fazendaLocalizada)

    await screen.findByTestId('mapa-mock')
    expect(propsDoMapa?.latitude).toBe(-13.45)
    expect(propsDoMapa?.longitude).toBe(-56.08)
    expect(screen.queryByText(/Fazenda sem localização/)).not.toBeInTheDocument()
  })

  it('fazenda sem coordenada não usa o aparelho e avisa para procurar o talhão', async () => {
    abrir(talhaoSemPonto, fazendaSemCoordenada)

    await screen.findByTestId('mapa-mock')
    expect(propsDoMapa?.centroInicial).toBeUndefined()
    expect(propsDoMapa?.usarPosicaoDoAparelho).toBe(false)
    expect(
      screen.getByText('Fazenda sem localização: procure o talhão no mapa.'),
    ).toBeInTheDocument()
  })
})
