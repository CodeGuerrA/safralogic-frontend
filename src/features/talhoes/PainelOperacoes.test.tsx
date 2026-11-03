import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PainelOperacoes } from './PainelOperacoes'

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
  })

  it('lista só as operações deste talhão, não as de outro', async () => {
    mockApi()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    expect(await screen.findByText('Pulverização')).toBeInTheDocument()
    expect(screen.getByText('Colheita')).toBeInTheDocument()
    expect(screen.getByText('Pendente')).toBeInTheDocument()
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

  it('finalizar operação pendente confirma e dispara PUT no /finalize certo', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Pulverização')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /Ações de/ }))
    await usuario.click(await screen.findByRole('menuitem', { name: 'Finalizar' }))

    const dialog = screen.getByRole('alertdialog')
    await usuario.click(within(dialog).getByRole('button', { name: 'Finalizar' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).endsWith('/operations/500/finalize'),
      )
      expect(chamada).toBeDefined()
    })
  })

  it('operação já finalizada não tem opção de finalizar de novo', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Colheita')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /Ações de/ }))

    expect(screen.queryByRole('menuitem', { name: 'Finalizar' })).not.toBeInTheDocument()
  })

  it('operação finalizada é só leitura: sem Editar, com Reabrir que chama o /reopen', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelOperacoes talhaoId={100} />)

    const linha = (await screen.findByText('Colheita')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /Ações de/ }))
    expect(screen.queryByRole('menuitem', { name: /Editar/ })).not.toBeInTheDocument()
    await usuario.click(await screen.findByRole('menuitem', { name: 'Reabrir operação' }))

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
    await usuario.click(within(linha).getByRole('button', { name: /Ações de/ }))
    await usuario.click(await screen.findByRole('menuitem', { name: 'Excluir' }))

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
})
