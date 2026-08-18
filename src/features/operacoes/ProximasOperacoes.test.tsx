import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { Operacao, Talhao } from '@/api/tipos'
import { ProximasOperacoes } from './ProximasOperacoes'

const talhao: Talhao = {
  id: 1,
  farmId: 10,
  name: 'Talhão 12',
  area: 100,
  crop: 'Soja',
  soilType: 'Argiloso',
}

const mapa = new Map([[1, talhao]])

function dataRelativa(dias: number) {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  const ano = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

function operacao(over: Partial<Operacao> & { id: number }): Operacao {
  return {
    fieldId: 1,
    cycleId: null,
    type: 'PLANTING',
    status: 'PENDING',
    date: dataRelativa(3),
    hora: '',
    produto: null,
    dosagem: null,
    area: null,
    equipamento: null,
    operador: null,
    variedadeCultura: null,
    estimativaProdutividade: null,
    umidadeGraos: null,
    destino: null,
    ...over,
  }
}

describe('ProximasOperacoes', () => {
  it('usa rótulo relativo em vez de data crua para o que é urgente', () => {
    render(
      <ProximasOperacoes
        carregando={false}
        talhaoPorId={mapa}
        operacoes={[
          operacao({ id: 1, date: dataRelativa(0) }),
          operacao({ id: 2, date: dataRelativa(1) }),
          operacao({ id: 3, date: dataRelativa(4) }),
        ]}
      />,
    )

    expect(screen.getByText('Hoje')).toBeInTheDocument()
    expect(screen.getByText('Amanhã')).toBeInTheDocument()
    expect(screen.getByText('Em 4 dias')).toBeInTheDocument()
  })

  it('destaca operação com data vencida', () => {
    render(
      <ProximasOperacoes
        carregando={false}
        talhaoPorId={mapa}
        operacoes={[operacao({ id: 1, date: dataRelativa(-3) })]}
      />,
    )

    expect(screen.getByText('Atrasada há 3d')).toBeInTheDocument()
  })

  it('ignora operações já concluídas', () => {
    render(
      <ProximasOperacoes
        carregando={false}
        talhaoPorId={mapa}
        operacoes={[
          operacao({ id: 1, status: 'COMPLETED', type: 'HARVESTING' }),
          operacao({ id: 2, status: 'PENDING', type: 'PLANTING' }),
        ]}
      />,
    )

    expect(screen.getByText('Plantio')).toBeInTheDocument()
    expect(screen.queryByText('Colheita')).not.toBeInTheDocument()
  })

  it('ordena por data, da mais próxima para a mais distante', () => {
    render(
      <ProximasOperacoes
        carregando={false}
        talhaoPorId={mapa}
        operacoes={[
          operacao({ id: 1, date: dataRelativa(10), type: 'HARVESTING' }),
          operacao({ id: 2, date: dataRelativa(0), type: 'PLANTING' }),
        ]}
      />,
    )

    const itens = screen.getAllByRole('listitem')
    expect(itens[0]).toHaveTextContent('Plantio')
    expect(itens[1]).toHaveTextContent('Colheita')
  })

  it('avisa quando não há nada pendente, em vez de lista vazia', () => {
    render(
      <ProximasOperacoes
        carregando={false}
        talhaoPorId={mapa}
        operacoes={[operacao({ id: 1, status: 'COMPLETED' })]}
      />,
    )

    expect(screen.getByText(/Tudo em dia/)).toBeInTheDocument()
  })

  it('não quebra quando o talhão da operação não existe', () => {
    render(
      <ProximasOperacoes
        carregando={false}
        talhaoPorId={new Map()}
        operacoes={[operacao({ id: 1 })]}
      />,
    )

    expect(screen.getByText(/Talhão não encontrado/)).toBeInTheDocument()
  })
})
