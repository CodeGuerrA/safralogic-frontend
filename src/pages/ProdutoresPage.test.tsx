import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { ProdutoresPage } from './ProdutoresPage'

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
        { id: 1, name: 'João Batista Moreira', document: '', whatsapp: '', email: '' },
      ])
    }
    if (url.includes('/farms')) return json([])
    return json([])
  })
}

describe('ProdutoresPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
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
})
