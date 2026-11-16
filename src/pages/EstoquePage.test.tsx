import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { EstoquePage } from './EstoquePage'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const insumo = (id: number, name: string, over: Record<string, unknown> = {}) => ({
  id,
  farmId: 10,
  name,
  category: 'FERTILIZER',
  unit: 'KG',
  balance: 500,
  averageCost: 3.2,
  stockValue: 1600,
  minimumBalance: 100,
  status: 'OK',
  ...over,
})

function pagina(itens: unknown[], total = itens.length) {
  return {
    content: itens,
    page: { number: 0, size: 20, totalElements: total, totalPages: Math.ceil(total / 20) },
  }
}

function mockApi(resposta: () => Response) {
  const chamadas: string[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    chamadas.push(url)
    if (url.includes('/inventory-items')) return resposta()
    if (url.includes('/farms')) {
      return json([{ id: 10, producerId: 1, name: 'Boa Vista', fieldCount: 1 }])
    }
    return json([])
  })
  return chamadas
}

describe('EstoquePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lista o saldo e escreve a situação em texto, com o total', async () => {
    mockApi(() =>
      json(
        pagina([
          insumo(1, 'Ureia 45%'),
          insumo(2, 'Calcário', { balance: 20, status: 'BELOW_MINIMUM', unit: 'T' }),
          insumo(3, 'Glifosato', { balance: 0, status: 'OUT_OF_STOCK', unit: 'L' }),
        ]),
      ),
    )
    renderComProviders(<EstoquePage />)

    const linha = (await screen.findByText('Ureia 45%')).closest('tr')!
    expect(within(linha).getByText('Em estoque')).toBeInTheDocument()
    expect(screen.getByText('Abaixo do mínimo')).toBeInTheDocument()
    expect(screen.getByText('Sem saldo')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–3 de 3 insumos')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ureia 45%' })).toHaveAttribute('href', '/estoque/1')
  })

  it('o filtro "abaixo do mínimo" vai ao servidor', async () => {
    const chamadas = mockApi(() => json(pagina([insumo(1, 'Ureia 45%')])))
    renderComProviders(<EstoquePage />)
    await screen.findByText('Ureia 45%')

    await userEvent.click(screen.getByRole('checkbox', { name: 'Só abaixo do mínimo' }))

    await waitFor(() =>
      expect(chamadas.some((c) => c.includes('belowMinimum=true'))).toBe(true),
    )
  })

  it('sem nenhum insumo, mostra o vazio com o próximo passo', async () => {
    mockApi(() => json(pagina([])))
    renderComProviders(<EstoquePage />)

    expect(await screen.findByText('Nenhum insumo cadastrado')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Cadastrar insumo' }).length).toBeGreaterThan(0)
  })

  it('falha do servidor mostra o erro com "Tentar de novo"', async () => {
    mockApi(() => json({ message: 'falhou' }, 500))
    renderComProviders(<EstoquePage />)

    expect(await screen.findByText('Não deu para carregar o estoque')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })
})
