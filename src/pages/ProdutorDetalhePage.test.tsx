import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import { ProdutorDetalhePage } from './ProdutorDetalhePage'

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
  })

  it('mostra os dados do produtor formatados', async () => {
    mockApi()
    renderComId('1')

    expect(await screen.findByText('João Batista Moreira')).toBeInTheDocument()
    expect(screen.getByText('123.456.789-01')).toBeInTheDocument()
    expect(screen.getByText('(62) 98765-4321')).toBeInTheDocument()
    expect(screen.getByText('joao@fazenda.com.br')).toBeInTheDocument()
  })

  it('mostra traço quando o produtor não tem e-mail', async () => {
    mockApi()
    renderComId('2')

    expect(await screen.findByText('Maria Nunes')).toBeInTheDocument()
    const secaoEmail = screen.getByText('E-mail').closest('div')!
    expect(within(secaoEmail).getByText('—')).toBeInTheDocument()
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
