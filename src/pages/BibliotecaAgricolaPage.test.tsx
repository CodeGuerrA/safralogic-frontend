import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { BibliotecaAgricolaPage } from './BibliotecaAgricolaPage'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/agricultural-libraries')) {
      return json([{ id: 1, name: 'Ferrugem Asiática', type: 'DISEASE' }])
    }
    return json([])
  })
}

/** Mantém a lista em memória para o fluxo criar → fecha o modal → lista atualizada. */
function mockApiComCriacao() {
  const itens = [{ id: 1, name: 'Ferrugem Asiática', type: 'DISEASE' }]
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/agricultural-libraries') && init?.method === 'POST') {
      const corpo = JSON.parse(String(init.body)) as { name: string; type: string }
      const novo = { id: 2, name: corpo.name, type: corpo.type }
      itens.push(novo)
      return json(novo, 201)
    }
    if (url.includes('/agricultural-libraries')) return json(itens)
    return json([])
  })
}

describe('BibliotecaAgricolaPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<BibliotecaAgricolaPage />)

    expect(
      await screen.findByText('Não deu para carregar a biblioteca agrícola', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })

  it('lista os itens com o tipo em selo neutro (cor é para estado, não para tipo)', async () => {
    mockApi()
    renderComProviders(<BibliotecaAgricolaPage />)

    await screen.findByText('Ferrugem Asiática')
    expect(screen.getByText('Doença')).toHaveClass('bg-muted')
  })

  it('a busca acha pelo tipo em português', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<BibliotecaAgricolaPage />)

    await screen.findByText('Ferrugem Asiática')
    await usuario.type(screen.getByRole('searchbox'), 'doença')

    expect(screen.getByText('Ferrugem Asiática')).toBeInTheDocument()
  })

  it('"Cadastrar item" abre o modal de criação', async () => {
    mockApi()
    renderComProviders(<BibliotecaAgricolaPage />)

    await screen.findByText('Ferrugem Asiática')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar item' }))

    expect(
      screen.getByRole('heading', { name: 'Cadastrar item na biblioteca' }),
    ).toBeInTheDocument()
  })

  it('criar item fecha o modal e atualiza a lista', async () => {
    mockApiComCriacao()
    const usuario = userEvent.setup()
    renderComProviders(<BibliotecaAgricolaPage />)

    await screen.findByText('Ferrugem Asiática')
    await usuario.click(screen.getByRole('button', { name: 'Cadastrar item' }))

    await usuario.type(screen.getByLabelText('Nome'), 'Lagarta-elasmo')
    await usuario.click(screen.getByRole('button', { name: 'Salvar item' }))

    await screen.findByText('Lagarta-elasmo')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
