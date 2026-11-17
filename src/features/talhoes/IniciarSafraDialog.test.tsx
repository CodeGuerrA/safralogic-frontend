import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { IniciarSafraDialog } from './IniciarSafraDialog'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const safraCriada = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-11-10',
  endDate: null,
  status: 'ACTIVE',
}

function mockApi(resposta: () => Response = () => json(safraCriada, 201)) {
  const envios: { url: string; corpo: Record<string, unknown> }[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (init?.method === 'POST') {
      envios.push({
        url: String(input),
        corpo: init.body ? JSON.parse(String(init.body)) : {},
      })
      return resposta()
    }
    return json([])
  })
  return envios
}

function abrir(aoSalvar = vi.fn(), aoMudarAberto = vi.fn()) {
  renderComProviders(
    <IniciarSafraDialog
      aberto
      aoMudarAberto={aoMudarAberto}
      talhaoId={100}
      cultura="Soja"
      aoSalvar={aoSalvar}
    />,
  )
  return { aoSalvar, aoMudarAberto }
}

describe('IniciarSafraDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 17, 9, 0))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('abre com o campo "Início da safra" na data de hoje e o limite no mesmo dia', () => {
    mockApi()
    abrir()

    const campo = screen.getByLabelText('Início da safra')
    expect(campo).toHaveValue('2026-11-17')
    expect(campo).toHaveAttribute('max', '2026-11-17')
    expect(screen.getByRole('button', { name: 'Iniciar safra' })).toBeInTheDocument()
  })

  it('manda a data escolhida em startedOn e avisa quem chamou', async () => {
    const envios = mockApi()
    const { aoSalvar } = abrir()
    const usuario = userEvent.setup({ advanceTimers: () => {} })

    fireEvent.change(screen.getByLabelText('Início da safra'), {
      target: { value: '2026-11-10' },
    })
    await usuario.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    await waitFor(() => expect(envios).toHaveLength(1))
    expect(envios[0]!.url).toMatch(/\/fields\/100\/cycles$/)
    expect(envios[0]!.corpo).toEqual({ startedOn: '2026-11-10' })
    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())
  })

  it('recusa data futura no campo, sem chamar o servidor', async () => {
    const envios = mockApi()
    abrir()
    const usuario = userEvent.setup({ advanceTimers: () => {} })

    fireEvent.change(screen.getByLabelText('Início da safra'), {
      target: { value: '2026-11-20' },
    })
    await usuario.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    expect(
      await screen.findByText('A safra não pode começar no futuro.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Início da safra')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(envios).toHaveLength(0)
  })

  it('o 422 do servidor vira a mesma mensagem no campo', async () => {
    mockApi(() => json({ status: 422, error: 'Data inválida', messages: ['x'] }, 422))
    abrir()
    const usuario = userEvent.setup({ advanceTimers: () => {} })

    await usuario.click(screen.getByRole('button', { name: 'Iniciar safra' }))

    expect(
      await screen.findByText('A safra não pode começar no futuro.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Início da safra')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })
})
