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
    // Registros de uma safra: a lista da safra encerrada, que aqui nasce vazia.
    if (/\/cycles\/\d+\/(operations|visits)/.test(url)) {
      return json([])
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
    expect(resumo).toHaveTextContent('Área148,5 ha')
    expect(within(resumo).getByText('Latossolo')).toBeInTheDocument()
    expect(within(resumo).getByText('Em dia')).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('link', { name: 'Fazenda Boa Vista' })
        .map((a) => a.getAttribute('href')),
    ).toEqual(['/fazendas/10', '/fazendas/10'])
  })

  it('segura o resumo e as abas num esqueleto até o topo chegar inteiro, para nada se deslocar', async () => {
    mockApi()
    renderComId('100')

    expect(await screen.findByRole('status')).toHaveTextContent('Carregando o talhão')
    expect(screen.queryByText('Em dia')).not.toBeInTheDocument()
    expect(await screen.findByText('Em dia')).toBeInTheDocument()
    // Só o esqueleto do topo some; a aba de ZARC tem o dela ("Carregando a janela de plantio", 00bb4cc), que é outra coisa.
    expect(screen.queryByText('Carregando o talhão')).not.toBeInTheDocument()
  })

  it('abre na aba de operações; a aba vem do endereço e muda pelo clique', async () => {
    mockApi()
    renderComId('100')
    // As abas só valem depois do topo da ficha: antes dele há o esqueleto, com as abas travadas.
    await screen.findByText('Em dia')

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
    // Ação escrita e visível, sem menu: o clique abre direto a confirmação.
    expect(screen.queryByRole('button', { name: /Mais ações/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Excluir talhão' }))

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

  it('com safra em andamento, Excluir fica desabilitado e o motivo aparece escrito', async () => {
    mockApi([{ id: 7, fieldId: 100, status: 'ACTIVE', crop: 'Soja' }])
    renderComId('100')

    await screen.findByRole('heading', { name: 'Talhão 12' })
    expect(await screen.findByText('Encerre a safra para excluir')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Excluir talhão' })).toBeDisabled()
  })

  it('sem safra em andamento, Excluir segue habilitado e sem motivo', async () => {
    mockApi([{ id: 7, fieldId: 100, status: 'COMPLETED', crop: 'Soja' }])
    renderComId('100')

    await screen.findByRole('heading', { name: 'Talhão 12' })
    await screen.findByText('Safras')
    expect(screen.getByRole('button', { name: 'Excluir talhão' })).toBeEnabled()
    expect(screen.queryByText('Encerre a safra para excluir')).not.toBeInTheDocument()
  })

  it('mostra na janela a mensagem do servidor quando a exclusão é recusada (409)', async () => {
    mockApi()
    const base = vi.mocked(globalThis.fetch).getMockImplementation()!
    vi.mocked(globalThis.fetch).mockImplementation(async (input, init) => {
      if (init?.method === 'DELETE') {
        return new Response(
          JSON.stringify({
            status: 409,
            error: 'Conflict',
            messages: ['Encerre a safra antes de excluir o talhão'],
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return base(input, init)
    })
    renderComId('100')

    await screen.findByRole('heading', { name: 'Talhão 12' })
    await userEvent.click(screen.getByRole('button', { name: 'Excluir talhão' }))
    const dialog = screen.getByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Encerre a safra antes de excluir o talhão',
    )
    expect(navegarMock).not.toHaveBeenCalled()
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
