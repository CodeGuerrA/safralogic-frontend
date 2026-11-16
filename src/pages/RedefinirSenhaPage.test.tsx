import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { RedefinirSenhaPage } from './RedefinirSenhaPage'

const navegarMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const real =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...real, useNavigate: () => navegarMock }
})

function mockFetch(status: number, body: unknown = {}) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

async function preencherFormulario(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('E-mail'), 'agronomo@fazenda.com')
  await user.type(screen.getByLabelText('Código de 6 dígitos'), '123456')
  await user.type(screen.getByLabelText('Nova senha'), 'abc123')
  await user.type(screen.getByLabelText('Confirmar nova senha'), 'abc123')
}

describe('RedefinirSenhaPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
  })

  it('valida e-mail, código de 6 dígitos e confirmação de senha', async () => {
    const user = userEvent.setup()
    const fetchSpy = mockFetch(200)
    renderComProviders(<RedefinirSenhaPage />)

    await user.type(screen.getByLabelText('E-mail'), 'agronomo@fazenda.com')
    await user.type(screen.getByLabelText('Código de 6 dígitos'), '123')
    await user.type(screen.getByLabelText('Nova senha'), 'abc123')
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'diferente')
    await user.click(screen.getByRole('button', { name: 'Redefinir senha' }))

    expect(
      await screen.findByText('Digite os 6 números do código que chegou no seu e-mail.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'As duas senhas novas estão diferentes. Digite igual nos dois campos.',
      ),
    ).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('envia os dados certos e mostra sucesso', async () => {
    const fetchSpy = mockFetch(200)
    const user = userEvent.setup()
    renderComProviders(<RedefinirSenhaPage />)

    await preencherFormulario(user)
    await user.click(screen.getByRole('button', { name: 'Redefinir senha' }))

    expect(await screen.findByText(/Pronto! Redirecionando/)).toBeInTheDocument()

    const chamada = fetchSpy.mock.calls.find(([url]) =>
      String(url).endsWith('/auth/reset-password'),
    )
    expect(chamada).toBeDefined()
    expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({
      email: 'agronomo@fazenda.com',
      code: '123456',
      newPassword: 'abc123',
    })
  })

  it('mostra o erro do backend quando o código está errado', async () => {
    mockFetch(400, { messages: ['Código inválido ou expirado.'] })
    const user = userEvent.setup()
    renderComProviders(<RedefinirSenhaPage />)

    await preencherFormulario(user)
    await user.click(screen.getByRole('button', { name: 'Redefinir senha' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Código inválido ou expirado.',
    )
  })

  it('redireciona para o login depois do sucesso', async () => {
    mockFetch(200)
    const user = userEvent.setup()
    renderComProviders(<RedefinirSenhaPage />)

    await preencherFormulario(user)
    await user.click(screen.getByRole('button', { name: 'Redefinir senha' }))

    await screen.findByText(/Pronto! Redirecionando/)
    await waitFor(
      () => {
        expect(navegarMock).toHaveBeenCalledWith('/login', { replace: true })
      },
      { timeout: 3000 },
    )
  })
})
