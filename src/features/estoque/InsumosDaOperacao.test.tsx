import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import { InsumosDaOperacao } from './InsumosDaOperacao'
import type { LinhaDeInsumo } from './useInsumosDaOperacao'

const LINHA: LinhaDeInsumo = {
  insumoId: 1,
  nome: 'Ureia 45%',
  unidade: 'KG',
  quantidade: '150',
  saldo: 100,
  custoUnitario: 3,
}

function mockEstoque(itens: unknown[]) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    async () =>
      new Response(
        JSON.stringify({
          content: itens,
          page: { number: 0, size: 20, totalElements: itens.length, totalPages: 1 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
  )
}

describe('InsumosDaOperacao', () => {
  afterEach(() => vi.restoreAllMocks())

  it('avisa em texto quando a quantidade passa do saldo e mostra o custo previsto', async () => {
    mockEstoque([])
    renderComProviders(<InsumosDaOperacao linhas={[LINHA]} aoMudar={vi.fn()} fazendaId={10} />)

    expect(
      screen.getByText('Saldo insuficiente: há 100 kg e faltam 50 kg para finalizar.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Custo previsto dos insumos: R\$\s*450,00/)).toBeInTheDocument()
    expect(await screen.findByText(/ainda não tem insumo no estoque|Adicionar insumo/)).toBeInTheDocument()
  })

  it('sem talhão escolhido, pede o talhão em vez de listar', () => {
    renderComProviders(<InsumosDaOperacao linhas={[]} aoMudar={vi.fn()} fazendaId={null} />)

    expect(screen.getByText(/Escolha o talhão/)).toBeInTheDocument()
  })

  it('quantidade em branco pede o número', () => {
    mockEstoque([])
    renderComProviders(
      <InsumosDaOperacao linhas={[{ ...LINHA, quantidade: '' }]} aoMudar={vi.fn()} fazendaId={10} />,
    )

    expect(screen.getByText('Digite a quantidade usada.')).toBeInTheDocument()
  })
})
