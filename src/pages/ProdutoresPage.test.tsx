import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { ProdutoresPage } from './ProdutoresPage'

const navegarMock = vi.fn()
const avisoMock = vi.hoisted(() => vi.fn())

vi.mock('sonner', () => ({ toast: { success: avisoMock } }))

vi.mock('react-router-dom', async () => {
  const real =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...real, useNavigate: () => navegarMock }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/producers')) {
      return json([
        { id: 1, name: 'João Batista Moreira', document: '', whatsapp: '', email: '' },
      ])
    }
    if (url.includes('/farms')) return json([])
    return json([])
  })
}

/** Mantém a lista em memória para o fluxo criar → fecha o modal → lista atualizada. */
function mockApiComCriacao() {
  const produtores = [
    { id: 1, name: 'João Batista Moreira', document: '', whatsapp: '', email: '' },
  ]
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/farms')) return json([])
    if (url.includes('/producers') && init?.method === 'POST') {
      const corpo = JSON.parse(String(init.body)) as { name: string; email: string }
      const novo = {
        id: 2,
        name: corpo.name,
        email: corpo.email,
        whatsapp: '',
        document: '',
      }
      produtores.push(novo)
      return json(novo, 201)
    }
    if (url.includes('/producers')) return json(produtores)
    return json([])
  })
}

describe('ProdutoresPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
    avisoMock.mockClear()
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<ProdutoresPage />)

    expect(
      await screen.findByText('Não deu para carregar os produtores', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })

  it('clicar na linha leva ao detalhe do produtor', async () => {
    mockApi()
    renderComProviders(<ProdutoresPage />)

    const linha = (await screen.findByText('João Batista Moreira')).closest('tr')!
    await userEvent.click(linha)

    expect(navegarMock).toHaveBeenCalledWith('/produtores/1')
  })

  it('a página tem o título e o nome do produtor é um link para a ficha', async () => {
    mockApi()
    renderComProviders(<ProdutoresPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Produtores' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('João Batista Moreira')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /João Batista Moreira/ })).toHaveAttribute(
      'href',
      '/produtores/1',
    )
  })

  it('"Cadastrar produtor" abre o modal de criação', async () => {
    mockApi()
    renderComProviders(<ProdutoresPage />)

    await screen.findByText('João Batista Moreira')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar produtor' }))

    expect(
      screen.getByRole('heading', { name: 'Cadastrar produtor' }),
    ).toBeInTheDocument()
  })

  it('criar produtor fecha o modal e atualiza a lista', async () => {
    mockApiComCriacao()
    const usuario = userEvent.setup()
    renderComProviders(<ProdutoresPage />)

    await screen.findByText('João Batista Moreira')
    await usuario.click(screen.getByRole('button', { name: 'Cadastrar produtor' }))

    await usuario.type(screen.getByLabelText('Nome'), 'Maria Nova')
    await usuario.type(screen.getByLabelText('CPF ou CNPJ'), '12345678901')
    await usuario.type(screen.getByLabelText('E-mail'), 'maria@nova.com')
    await usuario.click(screen.getByRole('button', { name: 'Salvar produtor' }))

    await screen.findByText('Maria Nova')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(avisoMock).toHaveBeenCalledWith('Produtor salvo', {
      description: 'Maria Nova',
    })
  })

  it('filtra os produtores sem fazenda', async () => {
    mockApi()
    renderComProviders(<ProdutoresPage />, {
      initialEntries: ['/produtores?fazendas=com'],
    })

    expect(
      await screen.findByText(/Nenhum produtor com esses filtros/),
    ).toBeInTheDocument()
    expect(screen.queryByText('João Batista Moreira')).not.toBeInTheDocument()
    expect(screen.getByText(/Filtros ativos: Fazendas: Com fazendas/)).toBeInTheDocument()
  })
})
