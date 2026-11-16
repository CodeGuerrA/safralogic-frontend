import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Insumo } from '@/api/tipos'
import { AjusteDialog } from './AjusteDialog'
import { EntradaDialog } from './EntradaDialog'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const INSUMO: Insumo = {
  id: 7,
  farmId: 10,
  nome: 'Ureia 45%',
  grupo: 'FERTILIZER',
  unidade: 'KG',
  saldo: 500,
  custoMedio: 3.2,
  valorEmEstoque: 1600,
  minimo: null,
  situacao: 'OK',
}

function mockPost() {
  const corpos: unknown[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    corpos.push(init?.body ? JSON.parse(String(init.body)) : null)
    return new Response(JSON.stringify({ id: 1 }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  return corpos
}

describe('EntradaDialog', () => {
  afterEach(() => vi.restoreAllMocks())

  it('registra a entrada com quantidade, preço e data', async () => {
    const corpos = mockPost()
    const aoSalvar = vi.fn()
    renderComProviders(
      <EntradaDialog aberto aoMudarAberto={vi.fn()} insumo={INSUMO} aoSalvar={aoSalvar} />,
    )

    await userEvent.type(screen.getByLabelText('Quantidade (kg)'), '200')
    await userEvent.type(screen.getByLabelText('Preço de cada kg (R$)'), '3,50')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar entrada' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())
    expect(corpos[0]).toMatchObject({ quantity: 200, unitCost: 3.5 })
  })

  it('mostra as seções numeradas e quantos itens faltam', () => {
    renderComProviders(
      <EntradaDialog aberto aoMudarAberto={vi.fn()} insumo={INSUMO} aoSalvar={vi.fn()} />,
    )

    expect(screen.getByRole('heading', { name: 'O que entrou' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Quando comprou' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Alguma observação' })).toBeInTheDocument()
    expect(screen.getByText('Opcional')).toBeInTheDocument()
    expect(screen.getByText('Faltam 2 itens para registrar a entrada.')).toBeInTheDocument()
  })

  it('sem quantidade, mostra o erro e não envia', async () => {
    const corpos = mockPost()
    renderComProviders(
      <EntradaDialog aberto aoMudarAberto={vi.fn()} insumo={INSUMO} aoSalvar={vi.fn()} />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Registrar entrada' }))

    expect(await screen.findByText('Digite a quantidade comprada.')).toBeInTheDocument()
    expect(corpos).toHaveLength(0)
  })
})

describe('AjusteDialog', () => {
  afterEach(() => vi.restoreAllMocks())

  it('mostra as seções numeradas e quantos itens faltam', () => {
    renderComProviders(
      <AjusteDialog aberto aoMudarAberto={vi.fn()} insumo={INSUMO} aoSalvar={vi.fn()} />,
    )

    expect(screen.getByRole('heading', { name: 'Quanto você contou' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Por que ajustar' })).toBeInTheDocument()
    expect(screen.getByText('Faltam 2 itens para registrar o ajuste.')).toBeInTheDocument()
  })

  it('escreve a diferença que o ajuste causa', async () => {
    mockPost()
    renderComProviders(
      <AjusteDialog aberto aoMudarAberto={vi.fn()} insumo={INSUMO} aoSalvar={vi.fn()} />,
    )

    await userEvent.type(screen.getByLabelText('Saldo contado (kg)'), '450')

    expect(screen.getByText('O estoque perde 50 kg.')).toBeInTheDocument()
  })

  it('recusa saldo contado igual ao do sistema', async () => {
    const corpos = mockPost()
    renderComProviders(
      <AjusteDialog aberto aoMudarAberto={vi.fn()} insumo={INSUMO} aoSalvar={vi.fn()} />,
    )

    await userEvent.type(screen.getByLabelText('Saldo contado (kg)'), '500')
    await userEvent.type(screen.getByLabelText('Motivo'), 'Contagem')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar ajuste' }))

    expect(await screen.findByText(/não há o que ajustar/)).toBeInTheDocument()
    expect(corpos).toHaveLength(0)
  })

  it('envia o saldo contado e o motivo', async () => {
    const corpos = mockPost()
    const aoSalvar = vi.fn()
    renderComProviders(
      <AjusteDialog aberto aoMudarAberto={vi.fn()} insumo={INSUMO} aoSalvar={aoSalvar} />,
    )

    await userEvent.type(screen.getByLabelText('Saldo contado (kg)'), '450')
    await userEvent.type(screen.getByLabelText('Motivo'), 'Perda no armazém')
    await userEvent.click(screen.getByRole('button', { name: 'Registrar ajuste' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())
    expect(corpos[0]).toEqual({ countedBalance: 450, reason: 'Perda no armazém' })
  })
})
