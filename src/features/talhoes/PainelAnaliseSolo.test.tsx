import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PainelAnaliseSolo } from './PainelAnaliseSolo'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// Corpo em texto, não em Blob: o jsdom troca o Blob global e o Response do Node não lê o dele.
function respostaPdf() {
  return new Response('%PDF-1.4 conteúdo', {
    status: 200,
    headers: { 'Content-Type': 'application/pdf' },
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'DELETE') return new Response(null, { status: 204 })
    if (url.includes('/soil-analyses/pdf/')) return respostaPdf()
    if (url.includes('/soil-analyses')) {
      return json([
        {
          id: 1,
          fieldId: 100,
          fileName: 'laudo-2026-08.pdf',
          objectKey: 'talhoes/100/laudo-2026-08.pdf',
          createdAt: '2026-08-10T14:00:00',
        },
      ])
    }
    return json([])
  })
}

describe('PainelAnaliseSolo', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lista as análises do talhão', async () => {
    mockApi()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    expect(await screen.findByText('laudo-2026-08.pdf')).toBeInTheDocument()
    expect(screen.getByText('10/08/2026')).toBeInTheDocument()
  })

  it('"Enviar laudo" abre o modal de envio', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    await screen.findByText('laudo-2026-08.pdf')
    await usuario.click(screen.getByRole('button', { name: 'Enviar laudo' }))

    expect(
      screen.getByRole('dialog', { name: 'Enviar laudo' }),
    ).toBeInTheDocument()
  })

  it('clicar na linha abre o preview do PDF', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    const linha = (await screen.findByText('laudo-2026-08.pdf')).closest('tr')!
    await usuario.click(linha)

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('laudo-2026-08.pdf')).toBeInTheDocument()
    await waitFor(() => {
      expect(dialog.querySelector('iframe')).toBeInTheDocument()
    })
  })

  it('excluir análise confirma e dispara DELETE', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    const linha = (await screen.findByText('laudo-2026-08.pdf')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /Ações de/ }))
    await usuario.click(await screen.findByRole('menuitem', { name: 'Excluir' }))

    const dialog = screen.getByRole('alertdialog')
    await usuario.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/soil-analyses/1') && init?.method === 'DELETE',
      )
      expect(chamada).toBeDefined()
    })
  })

  it('não mostra "Editar" — a análise de solo não tem edição', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelAnaliseSolo talhaoId={100} />)

    const linha = (await screen.findByText('laudo-2026-08.pdf')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: /Ações de/ }))

    expect(screen.queryByRole('menuitem', { name: 'Editar' })).not.toBeInTheDocument()
  })
})
