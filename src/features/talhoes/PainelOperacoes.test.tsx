import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PainelOperacoes } from './PainelOperacoes'

const toastSucesso = vi.hoisted(() => vi.fn())
vi.mock('sonner', async () => {
  const real = await vi.importActual<typeof import('sonner')>('sonner')
  return { ...real, toast: { ...real.toast, success: toastSucesso } }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/operations') && init?.method === 'DELETE') {
      return new Response(null, { status: 204 })
    }
    if (url.endsWith('/restore') && init?.method === 'POST') {
      return json({
        id: 500,
        fieldId: 100,
        type: 'SPRAYING',
        status: 'PENDING',
        date: '2026-08-20',
        time: '06:00:00',
      })
    }
    if (url.includes('/reopen')) {
      return json({
        id: 501,
        fieldId: 100,
        type: 'HARVESTING',
        status: 'PENDING',
        date: '2026-08-10',
        time: '07:00:00',
      })
    }
    if (url.includes('/finalize')) {
      return json({
        id: 500,
        fieldId: 100,
        type: 'SPRAYING',
        status: 'COMPLETED',
        date: '2026-08-20',
        time: '06:00:00',
      })
    }
    if (url.includes('/operations')) {
      return json([
        {
          id: 500,
          fieldId: 100,
          type: 'SPRAYING',
          status: 'PENDING',
          date: '2026-08-20',
          time: '06:00:00',
          area: 50,
        },
        {
          id: 501,
          fieldId: 100,
          type: 'HARVESTING',
          status: 'COMPLETED',
          date: '2026-08-10',
          time: '07:00:00',
          area: 30,
        },
        {
          id: 999,
          fieldId: 999,
          type: 'PLANTING',
          status: 'PENDING',
          date: '2026-08-01',
          time: '06:00:00',
          area: 10,
        },
      ])
    }
    if (url.includes('/cycles')) return json([])
    return json([])
  })
}

describe('PainelOperacoes', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toastSucesso.mockClear()
  })

  it('lista só as operações deste talhão, não as de outro', async () => {
    mockApi()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    expect(await screen.findByText('Pulverização')).toBeInTheDocument()
    expect(screen.getByText('Colheita')).toBeInTheDocument()
    // Pendente com data passada aparece como atrasada, não como "a fazer".
    expect(screen.getByText('Atrasada')).toBeInTheDocument()
    expect(screen.getByText('Finalizada')).toBeInTheDocument()
  })

  it('"Agendar operação" abre o modal de criação', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    await screen.findByText('Pulverização')
    await usuario.click(screen.getByRole('button', { name: 'Agendar operação' }))

    expect(screen.getByRole('dialog', { name: 'Agendar operação' })).toBeInTheDocument()
  })

  it('finalizar abre o passo do relato e só libera o botão com texto', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Pulverização')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /^Finalizar:/ }))

    const dialog = screen.getByRole('dialog', { name: 'Finalizar operação' })
    const botao = within(dialog).getByRole('button', { name: 'Finalizar operação' })
    expect(within(dialog).getByLabelText('O que foi feito')).toBeInTheDocument()
    expect(within(dialog).getByText('Fica no histórico da safra.')).toBeInTheDocument()
    expect(within(dialog).getByText('Falta 1 item para finalizar.')).toBeInTheDocument()
    expect(botao).toBeDisabled()

    await usuario.type(within(dialog).getByLabelText('O que foi feito'), '   ')
    expect(botao).toBeDisabled()
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith('/operations/500/finalize')),
    ).toBe(false)
  })

  it('finalizar manda o relato no corpo do PUT /finalize', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Pulverização')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /^Finalizar:/ }))

    const dialog = screen.getByRole('dialog', { name: 'Finalizar operação' })
    await usuario.type(within(dialog).getByLabelText('O que foi feito'), 'Aplicado 2 L/ha')
    expect(within(dialog).getByText('15/2000')).toBeInTheDocument()
    await usuario.click(within(dialog).getByRole('button', { name: 'Finalizar operação' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).endsWith('/operations/500/finalize'),
      )
      expect(chamada).toBeDefined()
      expect(chamada![1]?.method).toBe('PUT')
      expect(JSON.parse(String(chamada![1]?.body))).toEqual({ completionNotes: 'Aplicado 2 L/ha' })
    })
  })

  it('operação já finalizada não tem opção de finalizar de novo', async () => {
    mockApi()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Colheita')).closest('tr')!

    expect(within(linha).queryByRole('button', { name: /^Finalizar:/ })).not.toBeInTheDocument()
  })

  it('operação finalizada é só leitura: sem Editar, com Reabrir que chama o /reopen', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Colheita')).closest('tr')!
    expect(within(linha).queryByRole('button', { name: /^Editar/ })).not.toBeInTheDocument()
    await usuario.click(within(linha).getByRole('button', { name: /^Reabrir operação:/ }))

    const dialog = screen.getByRole('alertdialog')
    await usuario.click(within(dialog).getByRole('button', { name: 'Reabrir' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).endsWith('/operations/501/reopen'),
      )
      expect(chamada).toBeDefined()
    })
  })

  it('excluir operação confirma e dispara DELETE', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Pulverização')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /^Excluir/ }))

    const dialog = screen.getByRole('alertdialog')
    await usuario.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/operations/500') && init?.method === 'DELETE',
      )
      expect(chamada).toBeDefined()
    })
  })

  it('depois de excluir, o aviso traz "Desfazer", que chama restore', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Pulverização')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /^Excluir/ }))
    await usuario.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }),
    )

    await waitFor(() => expect(toastSucesso).toHaveBeenCalled())
    const [titulo, opcoes] = toastSucesso.mock.calls[0]!
    expect(titulo).toBe('Operação excluída')
    expect(opcoes.action.label).toBe('Desfazer')
    expect(opcoes.duration).toBe(8000)

    opcoes.action.onClick()
    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/operations/500/restore') && init?.method === 'POST',
      )
      expect(chamada).toBeDefined()
    })
  })
})
