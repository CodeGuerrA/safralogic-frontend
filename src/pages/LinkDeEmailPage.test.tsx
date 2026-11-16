import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { CancelarTrocaDeEmailPage, ConfirmarEmailPage } from './LinkDeEmailPage'

function mockFetch(status: number, corpo: unknown = undefined) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    corpo === undefined ? new Response(null, { status }) : Response.json(corpo, { status }),
  )
}

describe('ConfirmarEmailPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('só confirma no clique (abrir o link sozinho não troca nada)', async () => {
    const fetchMock = mockFetch(200, { status: 'COMPLETED', sessionsEnded: true })
    renderComProviders(<ConfirmarEmailPage />, {
      initialEntries: ['/confirmar-email?token=abc123'],
    })

    expect(screen.getByRole('heading', { name: 'Confirmar a troca de e-mail' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar a troca' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Entre de novo com o e-mail novo')
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toMatch(/\/users\/email-change\/confirm$/)
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({ token: 'abc123' })
    // Rota pública: nenhum Bearer vai junto
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)
    expect(screen.getByRole('link', { name: 'Ir para o login' })).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('primeiro link: diz que falta confirmar no outro e-mail, sem dizer que trocou', async () => {
    mockFetch(200, { status: 'WAITING_OTHER_ADDRESS', sessionsEnded: false })
    renderComProviders(<ConfirmarEmailPage />, {
      initialEntries: ['/confirmar-email?token=abc123'],
    })

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar a troca' }))

    expect(await screen.findByRole('heading', { name: 'Falta confirmar no outro e-mail' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('o e-mail da conta continua o mesmo')
    expect(screen.queryByText('E-mail trocado')).not.toBeInTheDocument()
  })

  it('trocou mas as sessões não encerraram: avisa para sair nos outros aparelhos', async () => {
    mockFetch(200, { status: 'COMPLETED', sessionsEnded: false })
    renderComProviders(<ConfirmarEmailPage />, {
      initialEntries: ['/confirmar-email?token=abc123'],
    })

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar a troca' }))

    expect(await screen.findByRole('status')).toHaveTextContent('foi trocado')
    expect(screen.getByRole('alert')).toHaveTextContent('Saia nos outros aparelhos')
  })

  it('tira o token do endereço da página depois de lido', async () => {
    renderComProviders(<ConfirmarEmailPage />, {
      initialEntries: ['/confirmar-email?token=abc123'],
    })

    await screen.findByRole('button', { name: 'Confirmar a troca' })
    await waitFor(() => expect(window.location.search).not.toContain('token'))
    expect(document.body.innerHTML).not.toContain('abc123')
  })

  it('link vencido ou já usado mostra o erro do servidor e deixa tentar de novo', async () => {
    mockFetch(400, {
      code: 'EMAIL_CHANGE_TOKEN_INVALID',
      messages: ['Este link não vale mais: ele expira em 1 hora e só funciona uma vez.'],
    })
    renderComProviders(<ConfirmarEmailPage />, {
      initialEntries: ['/confirmar-email?token=velho'],
    })

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar a troca' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('só funciona uma vez')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Confirmar a troca' })).toBeEnabled(),
    )
  })

  it('sem token no endereço não oferece a ação', () => {
    const fetchMock = mockFetch(204)
    renderComProviders(<ConfirmarEmailPage />, { initialEntries: ['/confirmar-email'] })

    expect(screen.getByRole('heading', { name: 'Link incompleto' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirmar a troca' })).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('CancelarTrocaDeEmailPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('cancela pelo link do aviso e diz que o e-mail continua o mesmo', async () => {
    const fetchMock = mockFetch(204)
    renderComProviders(<CancelarTrocaDeEmailPage />, {
      initialEntries: ['/cancelar-troca-de-email?token=xyz'],
    })

    await userEvent.click(screen.getByRole('button', { name: 'Não fui eu, cancelar a troca' }))

    expect(await screen.findByRole('status')).toHaveTextContent('continua o mesmo')
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/users\/email-change\/cancel$/)
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({ token: 'xyz' })
  })
})
