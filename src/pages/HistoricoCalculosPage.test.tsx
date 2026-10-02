import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import { HistoricoCalculosPage } from './HistoricoCalculosPage'
import { CalculadoraTalhaoPage } from './CalculadoraTalhaoPage'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

describe('histórico de cálculos em página própria', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.listarTalhoes.mockResolvedValue([
      {
        id: 7,
        farmId: 3,
        name: 'Talhão Norte',
        area: 12.5,
        crop: 'Soja',
        soilType: 'Argiloso',
      },
    ])
    api.listarFazendas.mockResolvedValue([
      {
        id: 3,
        producerId: 1,
        name: 'Fazenda Boa Vista',
        city: 'Rio Verde',
        state: 'GO',
        fieldCount: 1,
        latitude: null,
        longitude: null,
      },
    ])
    api.listarCalculosAgronomicos.mockResolvedValue({
      itens: [],
      pagina: 0,
      totalPaginas: 0,
      totalItens: 0,
    })
    api.listarAnalisesSolo.mockResolvedValue([])
    api.listarFaixasPlausiveis.mockResolvedValue([])
    api.obterRegiaoManual.mockResolvedValue({
      region: 'CERRADO',
      limingMethod: 'LIMING_BASE_SATURATION',
    })
  })

  it('mostra a trilha até o histórico e o caminho de volta para a calculadora', async () => {
    renderComProviders(<HistoricoCalculosPage />, {
      initialEntries: ['/talhoes/7/calculadora/historico'],
      caminhoRota: '/talhoes/:id/calculadora/historico',
    })

    expect(
      await screen.findByRole('heading', { name: 'Histórico de cálculos' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Talhão Norte' })).toHaveAttribute(
      'href',
      '/talhoes/7',
    )
    expect(screen.getByRole('link', { name: /Abrir a calculadora/ })).toHaveAttribute(
      'href',
      '/talhoes/7/calculadora',
    )
    expect(await screen.findByText('Nenhum cálculo salvo')).toBeInTheDocument()
  })

  /* A calculadora não divide mais o espaço com a lista: leva ao histórico por um link. */
  it('a calculadora leva ao histórico em vez de mostrar a lista embaixo', async () => {
    renderComProviders(<CalculadoraTalhaoPage />, {
      initialEntries: ['/talhoes/7/calculadora'],
      caminhoRota: '/talhoes/:id/calculadora',
    })

    expect(
      await screen.findByRole('link', { name: /Histórico de cálculos/ }),
    ).toHaveAttribute('href', '/talhoes/7/calculadora/historico')
    expect(screen.queryByText('Nenhum cálculo salvo')).not.toBeInTheDocument()
  })
})
