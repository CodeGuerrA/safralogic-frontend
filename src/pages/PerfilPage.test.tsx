import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PerfilPage } from './PerfilPage'
import { setTokens, clearTokens } from '@/api/tokens'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** JWT com payload {sub, name, email, realm_access.roles} — mesmo formato que getUserInfo() decodifica. */
function tokenFalso(payload: Record<string, unknown>) {
  const base64Url = (obj: unknown) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${base64Url({ alg: 'none' })}.${base64Url(payload)}.assinatura`
}

describe('PerfilPage', () => {
  beforeEach(() => {
    setTokens(
      tokenFalso({
        sub: 'user-7',
        name: 'Guilherme Rubatto',
        email: 'guilherme@safralogic.com',
        realm_access: { roles: ['AGRONOMO'] },
      }),
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    clearTokens()
  })

  it('mostra o resumo com nome, papel e e-mail vindos do token', () => {
    renderComProviders(<PerfilPage />)

    expect(screen.getByText('Guilherme Rubatto')).toBeInTheDocument()
    expect(screen.getByText('Agrônomo')).toBeInTheDocument()
    expect(screen.getAllByText('guilherme@safralogic.com').length).toBeGreaterThan(0)
  })

  it('salvar e-mail chama PUT /users/{id}/email e mostra sucesso', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({}))
    const usuario = userEvent.setup()
    renderComProviders(<PerfilPage />)

    const campo = screen.getByLabelText('E-mail')
    await usuario.clear(campo)
    await usuario.type(campo, 'novo@safralogic.com')
    await usuario.click(screen.getByRole('button', { name: 'Salvar e-mail' }))

    expect(await screen.findByText('E-mail atualizado.')).toBeInTheDocument()
    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/users/user-7/email'),
    )!
    expect(chamada[1]?.method).toBe('PUT')
    expect(JSON.parse(String(chamada[1]?.body))).toEqual({ email: 'novo@safralogic.com' })
  })

  it('recusa nova senha fraca sem chamar a API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    const usuario = userEvent.setup()
    renderComProviders(<PerfilPage />)

    await usuario.type(screen.getByLabelText('Senha atual'), 'senhaAtual123!')
    await usuario.type(screen.getByLabelText('Nova senha'), 'fraca')
    await usuario.type(screen.getByLabelText('Confirmar nova senha'), 'fraca')
    await usuario.click(screen.getByRole('button', { name: 'Trocar senha' }))

    expect(await screen.findByText('Mínimo de 8 caracteres.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('troca de senha bem-sucedida chama PATCH e mostra sucesso', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(undefined, 204))
    const usuario = userEvent.setup()
    renderComProviders(<PerfilPage />)

    await usuario.type(screen.getByLabelText('Senha atual'), 'senhaAtual123!')
    await usuario.type(screen.getByLabelText('Nova senha'), 'NovaSenha1!')
    await usuario.type(screen.getByLabelText('Confirmar nova senha'), 'NovaSenha1!')
    await usuario.click(screen.getByRole('button', { name: 'Trocar senha' }))

    expect(await screen.findByText('Senha alterada.')).toBeInTheDocument()
    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/users/user-7/password'),
    )!
    expect(chamada[1]?.method).toBe('PATCH')
    expect(JSON.parse(String(chamada[1]?.body))).toEqual({
      currentPassword: 'senhaAtual123!',
      newPassword: 'NovaSenha1!',
      confirmationPassword: 'NovaSenha1!',
    })
  })

  it('mostra o erro da API sem apagar os campos quando a senha atual está errada', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ messages: ['Senha atual incorreta.'] }, 400),
    )
    const usuario = userEvent.setup()
    renderComProviders(<PerfilPage />)

    await usuario.type(screen.getByLabelText('Senha atual'), 'errada')
    await usuario.type(screen.getByLabelText('Nova senha'), 'NovaSenha1!')
    await usuario.type(screen.getByLabelText('Confirmar nova senha'), 'NovaSenha1!')
    await usuario.click(screen.getByRole('button', { name: 'Trocar senha' }))

    await waitFor(() => {
      expect(screen.getByText('Senha atual incorreta.')).toBeInTheDocument()
    })
  })
})
