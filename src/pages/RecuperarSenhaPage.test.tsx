import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { RecuperarSenhaPage } from './RecuperarSenhaPage'

function mockFetch(status: number, body: unknown = {}) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('RecuperarSenhaPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('exige e-mail válido antes de chamar a API', async () => {
    const user = userEvent.setup()
    const fetchSpy = mockFetch(200)
    renderComProviders(<RecuperarSenhaPage />)

    await user.click(screen.getByRole('button', { name: 'Enviar código' }))

    expect(await screen.findByText('Digite o seu e-mail.')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('sucesso mostra mensagem genérica e o caminho pra digitar o código', async () => {
    const fetchSpy = mockFetch(200)
    const user = userEvent.setup()
    renderComProviders(<RecuperarSenhaPage />)

    await user.type(screen.getByLabelText('E-mail'), 'agronomo@fazenda.com')
    await user.click(screen.getByRole('button', { name: 'Enviar código' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Se o e-mail estiver cadastrado',
    )
    expect(screen.getByRole('button', { name: 'Já tenho o código' })).toBeInTheDocument()

    const chamada = fetchSpy.mock.calls.find(([url]) =>
      String(url).endsWith('/auth/forgot-password'),
    )
    expect(chamada).toBeDefined()
    expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({
      email: 'agronomo@fazenda.com',
    })
  })

  it('404 mostra "e-mail não cadastrado"', async () => {
    mockFetch(404, { messages: ['not found'] })
    const user = userEvent.setup()
    renderComProviders(<RecuperarSenhaPage />)

    await user.type(screen.getByLabelText('E-mail'), 'inexistente@fazenda.com')
    await user.click(screen.getByRole('button', { name: 'Enviar código' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não há conta com esse e-mail. Confira se digitou o mesmo do cadastro.',
    )
  })
})
