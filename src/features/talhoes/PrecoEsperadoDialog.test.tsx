import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Ciclo } from '@/api/tipos'
import { PrecoEsperadoDialog } from './PrecoEsperadoDialog'

const safra: Ciclo = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi(resposta: () => Response = () => json(safra)) {
  const patches: { url: string; corpo: Record<string, unknown> }[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'PATCH') {
      patches.push({ url, corpo: JSON.parse(String(init.body)) })
      return resposta()
    }
    return json([])
  })
  return { patches }
}

function abrir(precoAtual: number | null, aoMudarAberto = vi.fn()) {
  renderComProviders(
    <PrecoEsperadoDialog
      aberto
      aoMudarAberto={aoMudarAberto}
      safra={safra}
      precoAtual={precoAtual}
    />,
  )
  return aoMudarAberto
}

describe('PrecoEsperadoDialog', () => {
  afterEach(() => vi.restoreAllMocks())

  it('grava o preço digitado em reais e fecha o diálogo', async () => {
    const { patches } = mockApi()
    const aoMudarAberto = abrir(null)
    const usuario = userEvent.setup()

    await usuario.type(screen.getByLabelText(/Preço esperado da saca/), '120,50')
    await usuario.click(screen.getByRole('button', { name: 'Salvar preço' }))

    await waitFor(() => expect(aoMudarAberto).toHaveBeenCalledWith(false))
    expect(patches).toHaveLength(1)
    expect(patches[0]?.url).toMatch(/\/cycles\/1\/expected-price$/)
    expect(patches[0]?.corpo).toEqual({ expectedSalePricePerBag: 120.5 })
  })

  it('mostra o preço informado e o campo já preenchido; "Apagar" manda nulo', async () => {
    const { patches } = mockApi()
    const aoMudarAberto = abrir(120.5)
    const usuario = userEvent.setup()

    expect(screen.getByLabelText(/Preço esperado da saca/)).toHaveValue('120,50')
    expect(screen.getByText('Alterar preço esperado')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Apagar preço esperado' }))

    await waitFor(() => expect(aoMudarAberto).toHaveBeenCalledWith(false))
    expect(patches[0]?.corpo).toEqual({ expectedSalePricePerBag: null })
  })

  it('zero é recusado no campo, sem chamar o servidor', async () => {
    const { patches } = mockApi()
    abrir(null)
    const usuario = userEvent.setup()

    await usuario.type(screen.getByLabelText(/Preço esperado da saca/), '0')
    await usuario.click(screen.getByRole('button', { name: 'Salvar preço' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Digite um preço maior que zero, ou deixe em branco para apagar.',
    )
    expect(patches).toHaveLength(0)
  })

  it('safra encerrada (422): mostra o erro do servidor e não fecha', async () => {
    mockApi(() =>
      json(
        { error: 'Safra encerrada: só leitura', message: 'Safra encerrada: só leitura' },
        422,
      ),
    )
    const aoMudarAberto = abrir(null)
    const usuario = userEvent.setup()

    await usuario.type(screen.getByLabelText(/Preço esperado da saca/), '90')
    await usuario.click(screen.getByRole('button', { name: 'Salvar preço' }))

    expect(await screen.findByText(/Safra encerrada/)).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalledWith(false)
  })
})
