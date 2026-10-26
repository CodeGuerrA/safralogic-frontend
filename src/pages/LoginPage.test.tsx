import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { LoginPage } from './LoginPage'
import { obterSenhaTemporaria } from '@/features/auth/trocaSenha'

function mockFetch(status: number, body: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    // Pula a cortina de abertura: ela cobre a tela por 620ms e não é o que
    // estes testes verificam. A intro tem teste próprio abaixo.
    sessionStorage.setItem('safraLogic_intro_vista', '1')
  })

  afterEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  it('exige usuário e senha antes de chamar a API', async () => {
    const user = userEvent.setup()
    const fetchSpy = mockFetch(200, {})
    renderComProviders(<LoginPage />)

    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByText('Digite o seu usuário.')).toBeInTheDocument()
    expect(screen.getByText('Digite a sua senha.')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('marca os campos inválidos para leitor de tela', async () => {
    const user = userEvent.setup()
    mockFetch(200, {})
    renderComProviders(<LoginPage />)

    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    await waitFor(() => {
      expect(screen.getByLabelText('Usuário')).toHaveAttribute('aria-invalid', 'true')
    })
    expect(screen.getByLabelText('Usuário')).toHaveAttribute(
      'aria-describedby',
      'erro-username',
    )
  })

  it('traduz 401 em mensagem de credencial, não no texto cru do backend', async () => {
    const user = userEvent.setup()
    mockFetch(401, { messages: ['Unauthorized'] })
    renderComProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Usuário'), 'agronomo')
    await user.type(screen.getByLabelText('Senha'), 'senha-errada')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Usuário ou senha incorretos.',
    )
  })

  it('avisa quando o backend está fora do ar', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Usuário'), 'agronomo')
    await user.type(screen.getByLabelText('Senha'), 'senha')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /não foi possível conectar ao servidor/i,
    )
  })

  it('alterna a visibilidade da senha', async () => {
    const user = userEvent.setup()
    renderComProviders(<LoginPage />)

    const senha = screen.getByLabelText('Senha')
    expect(senha).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(senha).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    expect(senha).toHaveAttribute('type', 'password')
  })

  it('marca a intro como vista para não repetir na mesma sessão', async () => {
    sessionStorage.clear()
    renderComProviders(<LoginPage />)

    await waitFor(
      () => {
        expect(sessionStorage.getItem('safraLogic_intro_vista')).toBe('1')
      },
      { timeout: 2000 },
    )

    // Segunda montagem já entra sem cortina: o formulário está utilizável de imediato.
    const { container } = renderComProviders(<LoginPage />)
    expect(container.querySelector('[aria-hidden].fixed')).toBeNull()
  })

  it('428 (senha temporária) guarda o userId em vez de mostrar erro de credencial', async () => {
    const user = userEvent.setup()
    mockFetch(428, {
      isSuccess: false,
      isPasswordChangeRequired: true,
      userId: 'user-999',
    })
    renderComProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Usuário'), 'agronomo')
    await user.type(screen.getByLabelText('Senha'), 'senha-temporaria')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    await waitFor(() => {
      expect(sessionStorage.getItem('safraLogic_set_password_userId')).toBe('user-999')
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    // A senha temporária segue em memória para a prova do primeiro acesso, nunca em storage.
    expect(obterSenhaTemporaria()).toBe('senha-temporaria')
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('senha-temporaria')
    expect(JSON.stringify({ ...localStorage })).not.toContain('senha-temporaria')
  })

  it('guarda os tokens e não deixa o refresh de fora', async () => {
    const user = userEvent.setup()
    mockFetch(200, { accessToken: 'acesso-123', refreshToken: 'refresh-123' })
    renderComProviders(<LoginPage />)

    await user.type(screen.getByLabelText('Usuário'), 'agronomo')
    await user.type(screen.getByLabelText('Senha'), 'senha-certa')
    await user.click(screen.getByRole('button', { name: /^entrar$/i }))

    await waitFor(() => {
      expect(sessionStorage.getItem('safraLogic_access_token')).toBe('acesso-123')
    })
    expect(sessionStorage.getItem('safraLogic_refresh_token')).toBe('refresh-123')
  })
})
