import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import type { Insumo } from '@/api/tipos'
import { ExtratoDoInsumo } from './ExtratoDoInsumo'

const INSUMO: Insumo = {
  id: 1,
  farmId: 10,
  nome: 'Teste - Ureia',
  grupo: 'FERTILIZER',
  unidade: 'KG',
  saldo: 450,
  custoMedio: 3.2,
  valorEmEstoque: 1440,
  minimo: null,
  situacao: 'OK',
}

const saida = {
  id: 7,
  itemId: 1,
  type: 'OUTPUT',
  quantity: -50,
  unitCost: 3.2,
  totalCost: -160,
  occurredOn: '2026-11-16',
  operationId: 12,
  operation: {
    id: 12,
    type: 'FERTILIZING',
    date: '2026-11-16',
    fieldId: 1,
    fieldName: 'Talhão 01',
  },
}

function extrato(content: unknown[]) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    async () =>
      new Response(
        JSON.stringify({
          content,
          page: { number: 0, totalPages: 1, totalElements: content.length },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
  )
}

describe('ExtratoDoInsumo', () => {
  afterEach(() => vi.restoreAllMocks())

  it('a saída diz de qual operação veio e leva até ela, em vez do número', async () => {
    extrato([saida])
    renderComProviders(<ExtratoDoInsumo insumo={INSUMO} />)

    const link = await screen.findByRole('link', { name: /Adubação de 16\/11\/2026, Talhão 01/ })
    expect(link).toHaveAttribute('href', '/talhoes/1?aba=operacoes')
    expect(screen.queryByText(/Operação 12/)).not.toBeInTheDocument()
  })

  it('operação que não existe mais aparece como excluída, sem link', async () => {
    extrato([{ ...saida, operation: null }])
    renderComProviders(<ExtratoDoInsumo insumo={INSUMO} />)

    expect(await screen.findByText('Operação excluída')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('entrada com observação mostra a observação, sem operação', async () => {
    extrato([
      {
        id: 3,
        itemId: 1,
        type: 'ENTRY',
        quantity: 500,
        unitCost: 3.2,
        totalCost: 1600,
        occurredOn: '2026-11-10',
        note: 'Nota fiscal 123',
      },
    ])
    renderComProviders(<ExtratoDoInsumo insumo={INSUMO} />)

    expect(await screen.findByText('Nota fiscal 123')).toBeInTheDocument()
    expect(screen.queryByText('Operação excluída')).not.toBeInTheDocument()
  })
})
