import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Operacao } from '@/api/tipos'
import { useSituacaoOperacao } from './useSituacaoOperacao'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const OPERACAO: Operacao = {
  id: 5,
  fieldId: 100,
  cycleId: null,
  type: 'FERTILIZING',
  status: 'PENDING',
  date: '2026-11-20',
  hora: '08:00',
  produto: null,
  dosagem: null,
  area: 10,
  equipamento: null,
  operador: null,
  variedadeCultura: null,
  estimativaProdutividade: null,
  umidadeGraos: null,
  destino: null,
}

function Tela() {
  const { pedir, dialogo } = useSituacaoOperacao()
  return (
    <>
      <button onClick={() => pedir(OPERACAO, 'finalizar')}>abrir</button>
      {dialogo}
    </>
  )
}

function mockApi(insumos: unknown[], finalizar: () => Response) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/inputs')) {
      return new Response(JSON.stringify(insumos), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    if (url.includes('/finalize')) return finalizar()
    return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } })
  })
}

const linha = (over: Record<string, unknown>) => ({
  itemId: 1,
  itemName: 'Ureia 45%',
  unit: 'KG',
  quantity: 100,
  balance: 500,
  shortage: 0,
  unitCost: 3,
  cost: 300,
  consumed: false,
  ...over,
})

describe('finalizar operação com insumos', () => {
  afterEach(() => vi.restoreAllMocks())

  it('mostra o que vai sair do estoque e deixa finalizar quando o saldo cobre', async () => {
    mockApi([linha({})], () => new Response('{}', { status: 200 }))
    renderComProviders(<Tela />)

    await userEvent.click(screen.getByText('abrir'))

    expect(await screen.findByText('Vai sair do estoque')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeEnabled()
  })

  it('com saldo insuficiente, bloqueia a confirmação e diz o que fazer', async () => {
    mockApi([linha({ balance: 40, shortage: 60 })], () => new Response('{}', { status: 200 }))
    renderComProviders(<Tela />)

    await userEvent.click(screen.getByText('abrir'))

    expect(await screen.findByText(/Não dá para finalizar com saldo insuficiente/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeDisabled()
  })

  it('o 422 do servidor vira um texto que explica o próximo passo', async () => {
    mockApi(
      [linha({})],
      () =>
        new Response(JSON.stringify({ message: 'x' }), {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        }),
    )
    renderComProviders(<Tela />)

    await userEvent.click(screen.getByText('abrir'))
    await screen.findByText('Vai sair do estoque')
    await userEvent.click(screen.getByRole('button', { name: 'Finalizar' }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('O estoque não cobre os insumos'),
    )
  })
})
