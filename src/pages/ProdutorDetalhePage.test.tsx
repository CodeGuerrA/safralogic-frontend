import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { ProdutorDetalhePage } from './ProdutorDetalhePage'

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

function mockApi({ talhoes = [] as unknown[], operacoes = [] as unknown[] } = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'DELETE') {
      return new Response(null, { status: 204 })
    }
    if (url.includes('/operations')) return json(operacoes)
    if (url.includes('/fields')) return json(talhoes)
    if (url.includes('/producers')) {
      return json([
        {
          id: 1,
          name: 'João Batista Moreira',
          document: '12345678901',
          whatsapp: '5562987654321',
          email: 'joao@fazenda.com.br',
        },
        { id: 2, name: 'Maria Nunes', document: '98765432100', whatsapp: '', email: '' },
      ])
    }
    if (url.includes('/farms')) {
      return json([
        {
          id: 10,
          producerId: 1,
          name: 'Fazenda Boa Vista',
          city: 'Rio Verde',
          state: 'GO',
          fieldCount: 2,
        },
        { id: 11, producerId: 1, name: 'Sítio Recanto', fieldCount: 0 },
        { id: 12, producerId: 2, name: 'Fazenda Nunes', fieldCount: 0 },
      ])
    }
    return json([])
  })
}

function renderComId(id: string) {
  return renderComProviders(<ProdutorDetalhePage />, {
    initialEntries: [`/produtores/${id}`],
    caminhoRota: '/produtores/:id',
  })
}

describe('ProdutorDetalhePage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
  })

  it('cada fazenda é um link para a ficha dela', async () => {
    mockApi()
    renderComId('1')

    expect(
      await screen.findByRole('link', { name: /Fazenda Boa Vista/ }),
    ).toHaveAttribute('href', '/fazendas/10')
  })

  it('mostra os dados do produtor formatados', async () => {
    mockApi()
    renderComId('1')

    expect(
      await screen.findByRole('heading', { name: 'João Batista Moreira' }),
    ).toBeInTheDocument()
    // O documento saiu do cabeçalho: a API só devolve a máscara
    // ("***.***.***-**"), que não informa nada a quem lê.
    expect(screen.queryByText('123.456.789-01')).not.toBeInTheDocument()
    expect(screen.getByText('(62) 98765-4321')).toBeInTheDocument()
    expect(screen.getByText('joao@fazenda.com.br')).toBeInTheDocument()
  })

  it('diz "Sem e-mail" quando o produtor não tem e-mail', async () => {
    mockApi()
    renderComId('2')

    expect(
      await screen.findByRole('heading', { name: 'Maria Nunes' }),
    ).toBeInTheDocument()
    const secaoEmail = screen.getByText('E-mail').closest('div')!
    expect(within(secaoEmail).getByText('Sem e-mail')).toBeInTheDocument()
  })

  it('a fazenda com operação atrasada pede atenção no resumo e sobe para o topo', async () => {
    mockApi({
      talhoes: [
        {
          id: 100,
          farmId: 11,
          identification: 'Talhão 1',
          area: 40,
          soilType: 'Latossolo',
        },
        {
          id: 101,
          farmId: 10,
          identification: 'Talhão 2',
          area: 60,
          soilType: 'Latossolo',
        },
      ],
      operacoes: [
        {
          id: 1,
          fieldId: 100,
          type: 'LIMING',
          status: 'PENDING',
          date: '2026-01-05',
          time: '06:00:00',
        },
      ],
    })
    renderComId('1')

    const resumo = await screen.findByRole('region', { name: 'Resumo do produtor' })
    expect(await within(resumo).findByText('1 operação atrasada')).toBeInTheDocument()
    expect(within(resumo).getByText('na Sítio Recanto')).toBeInTheDocument()
    expect(resumo).toHaveTextContent('100ha')

    const links = screen.getAllByRole('link', { name: /Fazenda Boa Vista|Sítio Recanto/ })
    expect(links[0]).toHaveTextContent('Sítio Recanto')
    // Uma no resumo e outra na linha da fazenda.
    expect(screen.getAllByText('1 operação atrasada')).toHaveLength(2)
  })

  it('lista só as fazendas deste produtor, não as de outro', async () => {
    mockApi()
    renderComId('1')

    expect(await screen.findByText('Fazenda Boa Vista')).toBeInTheDocument()
    expect(screen.getByText('Sítio Recanto')).toBeInTheDocument()
    expect(screen.queryByText('Fazenda Nunes')).not.toBeInTheDocument()
  })

  it('mostra "produtor não encontrado" para um id inexistente', async () => {
    mockApi()
    renderComId('999')

    expect(await screen.findByText('Produtor não encontrado')).toBeInTheDocument()
  })

  it('excluir produtor confirma e navega para a lista', async () => {
    const fetchMock = mockApi()
    renderComId('1')

    await screen.findByRole('heading', { name: 'João Batista Moreira' })
    // Excluir fica em "Mais ações", longe do clique por engano.
    await userEvent.click(
      screen.getByRole('button', { name: 'Mais ações de João Batista Moreira' }),
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Excluir produtor' }),
    )

    const dialog = screen.getByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(navegarMock).toHaveBeenCalledWith('/produtores'))
    expect(
      fetchMock.mock.calls.some(
        ([url, chamadaInit]) =>
          String(url).includes('/producers/1') && chamadaInit?.method === 'DELETE',
      ),
    ).toBe(true)
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComId('1')

    expect(
      await screen.findByText('Não deu para carregar o produtor', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })
})
