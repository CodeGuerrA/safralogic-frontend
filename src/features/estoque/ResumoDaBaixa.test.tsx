import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import type { InsumoDaOperacao } from '@/api/tipos'
import { ResumoDaBaixa } from './ResumoDaBaixa'

const linha = (over: Partial<InsumoDaOperacao>): InsumoDaOperacao => ({
  insumoId: 1,
  nome: 'Ureia 45%',
  unidade: 'KG',
  quantidade: 100,
  saldo: 500,
  falta: 0,
  custoUnitario: 3,
  custo: 300,
  baixado: false,
  ...over,
})

describe('ResumoDaBaixa', () => {
  it('lista o que vai sair do estoque, com o custo', () => {
    renderComProviders(<ResumoDaBaixa insumos={[linha({})]} />)

    expect(screen.getByText('Vai sair do estoque')).toBeInTheDocument()
    expect(screen.getByText('Ureia 45%')).toBeInTheDocument()
    expect(screen.queryByText(/Não dá para finalizar/)).not.toBeInTheDocument()
  })

  it('com falta, escreve quanto falta e o caminho para resolver', () => {
    renderComProviders(<ResumoDaBaixa insumos={[linha({ saldo: 40, falta: 60 })]} />)

    expect(screen.getByText(/Faltam 60 kg: o saldo é 40 kg/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Estoque' })).toHaveAttribute('href', '/estoque')
  })

  it('não mostra nada quando tudo já baixou ou não há insumo', () => {
    const { container } = renderComProviders(<ResumoDaBaixa insumos={[linha({ baixado: true })]} />)
    expect(container).toBeEmptyDOMElement()
  })
})
