import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { DefinirSenhaPage } from './DefinirSenhaPage'

const navegarMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const real =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...real, useNavigate: () => navegarMock }
})

const CHAVE = 'safraLogic_set_password_userId'

function mockFetch(status: number, body: unknown = {}) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    status === 204
      ? new Response(null, { status })
      : new Response(JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
  )
}

describe('DefinirSenhaPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
    sessionStorage.clear()
  })

  it('sem userId na sessão, não mostra o formulário', () => {
    renderComProviders(<DefinirSenhaPage />)

    expect(screen.queryByText('Defina sua senha')).not.toBeInTheDocument()
  })

  it('com userId na sessão, valida a força da senha', async () => {
    sessionStorage.setItem(CHAVE, 'user-123')
    const user = userEvent.setup()
    const fetchSpy = mockFetch(200)
    renderComProviders(<DefinirSenhaPage />)

    await user.type(screen.getByLabelText('Nova senha'), 'fraca')
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'fraca')
    await user.click(screen.getByRole('button', { name: 'Definir senha' }))

    expect(await screen.findByText('Use pelo menos 8 caracteres.')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('envia {newPassword} certo, limpa a sessão e mostra sucesso', async () => {
    sessionStorage.setItem(CHAVE, 'user-123')
    const fetchSpy = mockFetch(204)
    const user = userEvent.setup()
    renderComProviders(<DefinirSenhaPage />)

    await user.type(screen.getByLabelText('Nova senha'), 'Senha@123')
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'Senha@123')
    await user.click(screen.getByRole('button', { name: 'Definir senha' }))

    expect(await screen.findByText(/Faça login com sua nova senha/)).toBeInTheDocument()

    const chamada = fetchSpy.mock.calls.find(([url]) =>
      String(url).endsWith('/users/user-123/set-password'),
    )
    expect(chamada).toBeDefined()
    expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({ newPassword: 'Senha@123' })
    expect(sessionStorage.getItem(CHAVE)).toBeNull()

    await waitFor(
      () => {
        expect(navegarMock).toHaveBeenCalledWith('/login', { replace: true })
      },
      { timeout: 3000 },
    )
  })
})
