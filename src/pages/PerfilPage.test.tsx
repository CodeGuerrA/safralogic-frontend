import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PerfilPage } from './PerfilPage'

const toastSucesso = vi.hoisted(() => vi.fn())
vi.mock('sonner', async () => {
  const real = await vi.importActual<typeof import('sonner')>('sonner')
  return { ...real, toast: { ...real.toast, success: toastSucesso } }
})

const PENDENTE = {
  pendingEmail: 'nova@fazenda.com.br',
  expiresAt: '2099-01-01T00:00:00Z',
  newAddressConfirmed: false,
  currentAddressConfirmed: false,
}

/** Responde por rota: o GET da troca pendente e o que mais o teste precisar. */
function mockRotas(respostas: Record<string, () => Response>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((entrada, init) => {
    const chave = `${init?.method ?? 'GET'} ${new URL(String(entrada)).pathname}`
    const resposta = respostas[chave]
    return Promise.resolve(resposta ? resposta() : new Response(null, { status: 204 }))
  })
}

/** Token sem assinatura: o app só lê o corpo para saber quem está logado. */
function tokenDe(corpo: Record<string, unknown>) {
  const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, '')
  return `${b64({ alg: 'none' })}.${b64(corpo)}.x`
}

async function abrirTrocaDeEmail() {
  await userEvent.click(screen.getByRole('button', { name: 'Trocar e-mail' }))
  return screen.findByRole('dialog', { name: 'Trocar e-mail' })
}

describe('PerfilPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    sessionStorage.setItem(
      'safraLogic_access_token',
      tokenDe({
        sub: 'u-1',
        name: 'Ana Souza',
        preferred_username: 'ana',
        email: 'ana@fazenda.com.br',
        exp: Math.floor(Date.now() / 1000) + 3600,
        realm_access: { roles: ['AGRONOMO'] },
      }),
    )
    toastSucesso.mockClear()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('mostra nome, usuário e e-mail na caixa Conta', () => {
    renderComProviders(<PerfilPage />)

    expect(screen.getByRole('heading', { name: 'Meu perfil' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Conta' })).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    expect(screen.getByText('ana')).toBeInTheDocument()
    expect(screen.getByText('ana@fazenda.com.br')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Trocar senha' })).toBeInTheDocument()
  })

  it('o diálogo pede o novo e-mail e a senha atual, com mostrar e ocultar', async () => {
    mockRotas({})
    renderComProviders(<PerfilPage />)
    const dialogo = await abrirTrocaDeEmail()

    const email = within(dialogo).getByLabelText('Novo e-mail')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'email')

    const senha = within(dialogo).getByLabelText('Senha atual')
    expect(senha).toHaveAttribute('type', 'password')
    expect(senha).toHaveAttribute('autocomplete', 'current-password')

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Mostrar senha' }))
    expect(senha).toHaveAttribute('type', 'text')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Ocultar senha' }))
    expect(senha).toHaveAttribute('type', 'password')
  })

  it('sem a senha atual não chama o servidor', async () => {
    const fetchMock = mockRotas({})
    renderComProviders(<PerfilPage />)
    const dialogo = await abrirTrocaDeEmail()
    fetchMock.mockClear()

    await userEvent.type(within(dialogo).getByLabelText('Novo e-mail'), 'nova@fazenda.com.br')
    await userEvent.click(
      within(dialogo).getByRole('button', { name: 'Enviar links de confirmação' }),
    )

    expect(await within(dialogo).findByText('Digite a sua senha atual.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('pedido aceito diz que o e-mail só muda depois de confirmar, e mostra o pendente', async () => {
    const fetchMock = mockRotas({
      'POST /api/v1/users/u-1/email-change': () => Response.json(PENDENTE, { status: 202 }),
    })
    renderComProviders(<PerfilPage />)
    const dialogo = await abrirTrocaDeEmail()

    await userEvent.type(within(dialogo).getByLabelText('Novo e-mail'), 'nova@fazenda.com.br')
    await userEvent.type(within(dialogo).getByLabelText('Senha atual'), 'Atual@123')
    await userEvent.click(
      within(dialogo).getByRole('button', { name: 'Enviar links de confirmação' }),
    )

    const aviso = await within(dialogo).findByRole('status')
    expect(aviso).toHaveTextContent('Enviamos um link para nova@fazenda.com.br')
    expect(aviso).toHaveTextContent('O e-mail só muda depois que os dois confirmarem.')

    const envio = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(envio[1]?.body))).toEqual({
      newEmail: 'nova@fazenda.com.br',
      currentPassword: 'Atual@123',
    })

    // O e-mail da conta continua o antigo; o novo aparece como pendente
    await userEvent.click(within(dialogo).getAllByRole('button', { name: 'Fechar' })[0]!)
    expect(screen.getByText('ana@fazenda.com.br')).toBeInTheDocument()
    expect(await screen.findByText('nova@fazenda.com.br')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancelar troca' })).toBeInTheDocument()
  })

  it('senha incorreta aparece junto do campo da senha, sem fechar a janela', async () => {
    mockRotas({
      'POST /api/v1/users/u-1/email-change': () =>
        Response.json(
          { code: 'EMAIL_CHANGE_WRONG_PASSWORD', messages: ['x'] },
          { status: 400 },
        ),
    })
    renderComProviders(<PerfilPage />)
    const dialogo = await abrirTrocaDeEmail()

    await userEvent.type(within(dialogo).getByLabelText('Novo e-mail'), 'nova@fazenda.com.br')
    await userEvent.type(within(dialogo).getByLabelText('Senha atual'), 'errada')
    await userEvent.click(
      within(dialogo).getByRole('button', { name: 'Enviar links de confirmação' }),
    )

    expect(
      await within(dialogo).findByText('Senha incorreta. Confira e tente de novo.'),
    ).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Senha atual')).toHaveAccessibleDescription(
      'Senha incorreta. Confira e tente de novo.',
    )
    expect(within(dialogo).getByLabelText('Senha atual')).toHaveFocus()
    expect(screen.queryByText(/Enviamos um link/)).not.toBeInTheDocument()
  })

  it('409 mostra "Este e-mail já está em uso" junto do campo do e-mail', async () => {
    mockRotas({
      'POST /api/v1/users/u-1/email-change': () =>
        Response.json({ code: 'EMAIL_ALREADY_EXISTS', message: 'x' }, { status: 409 }),
    })
    renderComProviders(<PerfilPage />)
    const dialogo = await abrirTrocaDeEmail()

    await userEvent.type(within(dialogo).getByLabelText('Novo e-mail'), 'outra@fazenda.com')
    await userEvent.type(within(dialogo).getByLabelText('Senha atual'), 'Atual@123')
    await userEvent.click(
      within(dialogo).getByRole('button', { name: 'Enviar links de confirmação' }),
    )

    expect(await within(dialogo).findByText('Este e-mail já está em uso')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Novo e-mail')).toHaveAccessibleDescription(
      'Este e-mail já está em uso',
    )
  })

  it('o mesmo e-mail da conta mostra "Este já é o e-mail da conta." junto do campo', async () => {
    mockRotas({
      'POST /api/v1/users/u-1/email-change': () =>
        Response.json({ code: 'EMAIL_UNCHANGED', messages: ['x'] }, { status: 400 }),
    })
    renderComProviders(<PerfilPage />)
    const dialogo = await abrirTrocaDeEmail()

    await userEvent.type(within(dialogo).getByLabelText('Novo e-mail'), 'ana@fazenda.com.br')
    await userEvent.type(within(dialogo).getByLabelText('Senha atual'), 'Atual@123')
    await userEvent.click(
      within(dialogo).getByRole('button', { name: 'Enviar links de confirmação' }),
    )

    expect(await within(dialogo).findByText('Este já é o e-mail da conta.')).toBeInTheDocument()
    expect(within(dialogo).getByLabelText('Novo e-mail')).toHaveFocus()
    expect(within(dialogo).queryByText('Confira o e-mail digitado.')).not.toBeInTheDocument()
  })

  it('troca pendente vinda do servidor aparece ao abrir a página e pode ser cancelada', async () => {
    const fetchMock = mockRotas({
      'GET /api/v1/users/u-1/email-change': () => Response.json(PENDENTE),
    })
    renderComProviders(<PerfilPage />)

    expect(await screen.findByText('nova@fazenda.com.br')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar troca' }))

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE'),
      ).toBe(true),
    )
    await waitFor(() => expect(toastSucesso).toHaveBeenCalledWith('Troca de e-mail cancelada'))
    expect(screen.queryByText('nova@fazenda.com.br')).not.toBeInTheDocument()
  })

  it('mostra o estado de cada endereço: o que já confirmou e o que falta', async () => {
    const troca = { ...PENDENTE, currentAddressConfirmed: true }
    mockRotas({ 'GET /api/v1/users/u-1/email-change': () => Response.json(troca) })
    renderComProviders(<PerfilPage />)

    const novo = (await screen.findByText('E-mail novo')).closest('div')!
    const atual = screen.getByText('E-mail atual').closest('div')!
    expect(novo).toHaveTextContent('Falta confirmar no link enviado')
    expect(atual).toHaveTextContent('Confirmado')
    expect(atual).not.toHaveTextContent('Falta confirmar')
  })

  it('com troca pendente consulta o servidor a cada 60 segundos, não a cada 15', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const fetchMock = mockRotas({
        'GET /api/v1/users/u-1/email-change': () => Response.json(PENDENTE),
      })
      const consultas = () =>
        fetchMock.mock.calls.filter(
          ([url, init]) =>
            String(url).endsWith('/users/u-1/email-change') && (init?.method ?? 'GET') === 'GET',
        ).length
      renderComProviders(<PerfilPage />)
      expect(await screen.findByText('nova@fazenda.com.br')).toBeInTheDocument()
      const inicio = consultas()

      await vi.advanceTimersByTimeAsync(30_000)
      expect(consultas()).toBe(inicio)

      await vi.advanceTimersByTimeAsync(31_000)
      await waitFor(() => expect(consultas()).toBe(inicio + 1))
    } finally {
      vi.useRealTimers()
    }
  })

  it('pedido que some sem ser cancelado aqui renova a sessão (o e-mail foi trocado)', async () => {
    let pendente = true
    const fetchMock = mockRotas({
      'GET /api/v1/users/u-1/email-change': () =>
        pendente ? Response.json(PENDENTE) : new Response(null, { status: 204 }),
      // Com a troca confirmada o servidor encerrou as sessões: renovar falha
      'POST /api/v1/auth/refresh-token': () => Response.json({}, { status: 400 }),
    })
    sessionStorage.setItem('safraLogic_refresh_token', 'refresh-antigo')
    renderComProviders(<PerfilPage />)
    expect(await screen.findByText('nova@fazenda.com.br')).toBeInTheDocument()

    // Voltar para a aba faz a página olhar o servidor de novo
    pendente = false
    window.dispatchEvent(new Event('visibilitychange'))

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).endsWith('/auth/refresh-token')),
      ).toBe(true),
    )
    // Sem sessão, o token antigo (com o e-mail velho) não fica no navegador
    await waitFor(() => expect(sessionStorage.getItem('safraLogic_access_token')).toBeNull())
  })
})
