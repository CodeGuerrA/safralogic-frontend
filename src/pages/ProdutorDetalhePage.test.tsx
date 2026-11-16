import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

  it('cada fazenda é um link para a ficha dela, uma vez só', async () => {
    mockApi()
    renderComId('1')

    // Só a linha da lista: a área e a situação não se repetem numa divisão à parte.
    const links = await screen.findAllByRole('link', { name: /Fazenda Boa Vista/ })
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', '/fazendas/10')
  })

  it('mostra os dados do produtor na caixa, um por linha, formatados', async () => {
    mockApi()
    renderComId('1')

    expect(
      await screen.findByRole('heading', { name: 'João Batista Moreira' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Produtor' })).toBeInTheDocument()
    expect(screen.getByText('Documento').nextSibling).toHaveTextContent('123.456.789-01')
    expect(screen.getByText('WhatsApp').nextSibling).toHaveTextContent('(62) 98765-4321')
    expect(screen.getByRole('link', { name: 'joao@fazenda.com.br' })).toHaveAttribute(
      'href',
      'mailto:joao@fazenda.com.br',
    )
    // O que pede ação mora na ficha do talhão: nada de caixa de atenção aqui.
    expect(
      screen.queryByRole('region', { name: 'Resumo do produtor' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Remarcar/ })).not.toBeInTheDocument()
  })

  it('só mostra o contato que existe', async () => {
    mockApi()
    renderComId('2')

    expect(
      await screen.findByRole('heading', { name: 'Maria Nunes' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('E-mail')).not.toBeInTheDocument()
    expect(screen.queryByText('WhatsApp')).not.toBeInTheDocument()
    expect(screen.getByText('Documento').nextSibling).toHaveTextContent('987.654.321-00')
  })

  describe('com operação atrasada', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 0, 15, 12, 0))
    })
    afterEach(() => vi.useRealTimers())

    const talhoes = [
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
    ]
    const operacoes = [
      {
        id: 1,
        fieldId: 100,
        type: 'LIMING',
        status: 'PENDING',
        date: '2026-01-05',
        time: '06:00:00',
      },
      {
        id: 2,
        fieldId: 100,
        type: 'SPRAYING',
        status: 'PENDING',
        date: '2026-01-06',
        time: '06:00:00',
      },
    ]

    it('escreve a soma das atrasadas na linha da fazenda e a leva para o topo', async () => {
      mockApi({ talhoes, operacoes })
      renderComId('1')

      expect(await screen.findByText('2 atrasadas')).toBeInTheDocument()
      const linhas = screen.getAllByRole('row').slice(1) as [HTMLElement, HTMLElement]
      expect(within(linhas[0]).getByText('Sítio Recanto')).toBeInTheDocument()
      expect(within(linhas[0]).getByText('2 atrasadas')).toBeInTheDocument()
      expect(screen.getByText('Área total').nextSibling).toHaveTextContent('100 ha')
    })
  })

  it('produtor sem fazenda mostra um único vazio e um único "Cadastrar fazenda"', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/producers'))
        return json([{ id: 1, name: 'João Batista Moreira', document: '12345678901' }])
      return json([])
    })
    renderComId('1')

    expect(await screen.findByText('Nenhuma fazenda neste produtor')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Cadastrar/ })).toHaveLength(1)
    expect(
      screen.queryByRole('heading', { name: 'Divisão da área' }),
    ).not.toBeInTheDocument()
  })

  it('lista só as fazendas deste produtor, não as de outro', async () => {
    mockApi()
    renderComId('1')

    expect((await screen.findAllByText('Fazenda Boa Vista')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Sítio Recanto').length).toBeGreaterThan(0)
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
    await userEvent.click(screen.getByRole('button', { name: 'Excluir produtor' }))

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
    renderComId('1')

    await screen.findByRole('heading', { name: 'João Batista Moreira' })
    await userEvent.click(screen.getByRole('button', { name: 'Excluir produtor' }))
    const dialog = screen.getByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Encerre a safra antes de excluir o talhão',
    )
    expect(navegarMock).not.toHaveBeenCalled()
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
