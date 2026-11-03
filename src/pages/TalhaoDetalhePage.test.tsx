import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { TalhaoDetalhePage } from './TalhaoDetalhePage'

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

function mockApi(ciclos: unknown[] = []) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'DELETE') {
      return new Response(null, { status: 204 })
    }
    if (url.includes('/cycles')) {
      return json(ciclos)
    }
    if (url.includes('/soil-analyses')) {
      return json([])
    }
    if (url.includes('/visits')) {
      return json([])
    }
    if (url.includes('/fields')) {
      return json([
        {
          id: 100,
          farmId: 10,
          identification: 'Talhão 12',
          area: 148.5,
          currentCrop: 'Soja',
          soilType: 'Latossolo',
        },
      ])
    }
    if (url.includes('/farms')) {
      return json([{ id: 10, producerId: 1, name: 'Fazenda Boa Vista', fieldCount: 1 }])
    }
    return json([])
  })
}

function renderComId(id: string, busca = '') {
  return renderComProviders(<TalhaoDetalhePage />, {
    initialEntries: [`/talhoes/${id}${busca}`],
    caminhoRota: '/talhoes/:id',
  })
}

describe('TalhaoDetalhePage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
  })

  it('mostra os dados do talhão e a fazenda dona no breadcrumb', async () => {
    mockApi()
    renderComId('100')

    expect(await screen.findByRole('heading', { name: 'Talhão 12' })).toBeInTheDocument()
    const resumo = screen.getByRole('region', { name: 'Resumo do talhão' })
    expect(resumo).toHaveTextContent('Área148,5ha')
    expect(within(resumo).getByText('Latossolo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Fazenda Boa Vista' })).toHaveAttribute(
      'href',
      '/fazendas/10',
    )
  })

  it('abre na aba de operações; a aba vem do endereço e muda pelo clique', async () => {
    mockApi()
    renderComId('100')

    expect(await screen.findByRole('tab', { name: /Operações/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await userEvent.click(screen.getByRole('tab', { name: /Laudos e cálculo/ }))
    expect(screen.getByRole('link', { name: /Abrir calculadora/ })).toHaveAttribute(
      'href',
      '/talhoes/100/calculadora',
    )
  })

  it('mostra o painel de visitas com o gate de ciclo ativo', async () => {
    mockApi()
    renderComId('100', '?aba=visitas')

    expect(await screen.findByText('Nenhuma visita registrada')).toBeInTheDocument()
    expect(
      screen.getByText('Inicie a safra do talhão antes de registrar uma visita.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Registrar visita/ })).toBeDisabled()
  })

  it('mostra "talhão não encontrado" para um id inexistente', async () => {
    mockApi()
    renderComId('999')

    expect(await screen.findByText('Talhão não encontrado')).toBeInTheDocument()
  })

  it('excluir talhão confirma e navega para a fazenda dona', async () => {
    const fetchMock = mockApi()
    renderComId('100')

    await screen.findByRole('heading', { name: 'Talhão 12' })
    await userEvent.click(screen.getByRole('button', { name: 'Mais ações de Talhão 12' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Excluir talhão' }))

    const dialog = screen.getByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(navegarMock).toHaveBeenCalledWith('/fazendas/10'))
    expect(
      fetchMock.mock.calls.some(
        ([url, chamadaInit]) =>
          String(url).includes('/fields/100') && chamadaInit?.method === 'DELETE',
      ),
    ).toBe(true)
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComId('100')

    expect(
      await screen.findByText('Não deu para carregar o talhão', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })
})
