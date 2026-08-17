import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { FazendasPage } from './FazendasPage'

const navegarMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const real =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...real, useNavigate: () => navegarMock }
})

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/producers')) {
      return json([
        { id: 1, name: 'João Batista' },
        { id: 2, name: 'Santa Clara Ltda' },
      ])
    }
    if (url.includes('/farms')) {
      return json([
        {
          id: 10,
          producerId: 1,
          name: 'Boa Vista',
          city: 'Rio Verde',
          state: 'GO',
          fieldCount: 2,
        },
        { id: 11, producerId: 2, name: 'Sem Talhao', fieldCount: 0 },
      ])
    }
    if (url.includes('/fields')) {
      return json([
        { id: 100, farmId: 10, identification: 'T1', area: 100.5, soilType: 'Argiloso' },
        { id: 101, farmId: 10, identification: 'T2', area: 49.5, soilType: 'Argiloso' },
      ])
    }
    return json([])
  })
}

describe('FazendasPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
  })

  it('clicar na linha leva ao detalhe da fazenda', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    await userEvent.click(linha)

    expect(navegarMock).toHaveBeenCalledWith('/fazendas/10')
  })

  it('cruza a fazenda com o nome do produtor', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    expect(within(linha).getByText('João Batista')).toBeInTheDocument()
  })

  it('soma a área dos talhões da fazenda', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    // 100,5 + 49,5 = 150 ha
    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    expect(within(linha).getByText('150 ha')).toBeInTheDocument()
  })

  it('usa o fieldCount do backend, não uma contagem própria', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    expect(within(linha).getByText('2')).toBeInTheDocument()
  })

  it('mostra traço quando a fazenda não tem cidade nem área', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Sem Talhao')).closest('tr')!
    expect(within(linha).getAllByText('—').length).toBeGreaterThanOrEqual(2)
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<FazendasPage />)

    expect(
      await screen.findByText('Não deu para carregar as fazendas', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })
})
