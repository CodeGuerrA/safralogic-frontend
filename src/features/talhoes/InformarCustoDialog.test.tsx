import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Ciclo } from '@/api/tipos'
import { InformarCustoDialog } from './InformarCustoDialog'

const safra: Ciclo = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
}

const op = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  fieldId: 100,
  cycleId: '1',
  type: 'SPRAYING',
  status: 'PENDING',
  date: '2026-10-20',
  time: '08:00:00',
  area: 120.5,
  productDescription: 'Fungicida',
  ...extra,
})

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi(operacoes: unknown[]) {
  const puts: { url: string; corpo: Record<string, unknown> }[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'PUT') {
      puts.push({ url, corpo: JSON.parse(String(init.body)) })
      return json(op(1))
    }
    return json(operacoes)
  })
  return puts
}

function abrir() {
  return renderComProviders(
    <InformarCustoDialog aberto aoMudarAberto={vi.fn()} safra={safra} />,
  )
}

describe('InformarCustoDialog', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lista só a operação sem custo e salva o valor digitado', async () => {
    const puts = mockApi([op(1), op(2, { cost: 50 })])
    abrir()
    const usuario = userEvent.setup()

    const campo = await screen.findByLabelText(/Pulverização, 20\/10\/2026/)
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    await usuario.type(campo, '1.234,50')
    await usuario.click(screen.getByRole('button', { name: 'Salvar custos' }))

    await waitFor(() => expect(puts).toHaveLength(1))
    expect(puts[0]?.url).toMatch(/\/operations\/1$/)
    expect(puts[0]?.corpo.cost).toBe(1234.5)
  })

  it('operação finalizada sem custo recebe a orientação, sem campo', async () => {
    mockApi([op(3, { status: 'COMPLETED' })])
    abrir()

    expect(await screen.findByText(/1 operação finalizada sem custo/)).toBeInTheDocument()
    expect(
      screen.getByText(/reabra,\s+informe o custo e finalize de novo/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByRole('button', { name: 'Salvar custos' })).toBeDisabled()
  })

  it('custo inválido mostra o erro no campo e não envia', async () => {
    const puts = mockApi([op(1)])
    abrir()
    const usuario = userEvent.setup()

    await usuario.type(await screen.findByLabelText(/Pulverização/), '-1')
    await usuario.click(screen.getByRole('button', { name: 'Salvar custos' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('igual ou maior que zero')
    expect(puts).toHaveLength(0)
  })

  it('todas com custo: diz que está completo', async () => {
    mockApi([op(1, { cost: 10 })])
    abrir()
    expect(
      await screen.findByText('Todas as operações da safra já têm custo.'),
    ).toBeInTheDocument()
  })
})
