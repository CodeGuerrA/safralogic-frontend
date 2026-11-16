import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FinalizarOperacaoDialog } from './FinalizarOperacaoDialog'

function abrir() {
  render(
    <FinalizarOperacaoDialog
      rotuloOperacao="Pulverização"
      enviando={false}
      erro={null}
      aoConfirmar={vi.fn()}
      aoFechar={vi.fn()}
    />,
  )
  return userEvent.setup()
}

describe('FinalizarOperacaoDialog em etapas', () => {
  it('tem a seção do relato e o rodapé diz o que falta', async () => {
    const usuario = abrir()

    expect(screen.getByRole('region', { name: 'Relato' })).toBeInTheDocument()
    expect(screen.getByText('Falta 1 item para finalizar.')).toBeInTheDocument()

    await usuario.type(
      screen.getByLabelText('O que foi feito'),
      'Aplicado em toda a área',
    )

    expect(screen.getByText('Tudo pronto para finalizar.')).toBeInTheDocument()
  })

  it('o resumo mostra o relato digitado', async () => {
    const usuario = abrir()
    const resumo = screen.getByRole('complementary', { name: 'Resumo da operação' })
    expect(within(resumo).getByText('Pulverização')).toBeInTheDocument()

    await usuario.type(
      screen.getByLabelText('O que foi feito'),
      'Aplicado em toda a área',
    )

    expect(within(resumo).getByText('Aplicado em toda a área')).toBeInTheDocument()
  })

  it('manda o custo digitado junto com o relato', async () => {
    const aoConfirmar = vi.fn()
    render(
      <FinalizarOperacaoDialog
        rotuloOperacao="Pulverização"
        enviando={false}
        erro={null}
        aoConfirmar={aoConfirmar}
        aoFechar={vi.fn()}
      />,
    )
    const usuario = userEvent.setup()
    await usuario.type(screen.getByLabelText('O que foi feito'), 'Aplicado')
    await usuario.type(screen.getByLabelText('Custo da operação (R$)'), '1.234,50')
    await usuario.click(screen.getByRole('button', { name: 'Finalizar operação' }))
    expect(aoConfirmar).toHaveBeenCalledWith('Aplicado', { cost: 1234.5 })
  })

  it('sem custo digitado em operação sem custo, não manda o campo', async () => {
    const aoConfirmar = vi.fn()
    render(
      <FinalizarOperacaoDialog
        rotuloOperacao="Pulverização"
        enviando={false}
        erro={null}
        aoConfirmar={aoConfirmar}
        aoFechar={vi.fn()}
      />,
    )
    const usuario = userEvent.setup()
    await usuario.type(screen.getByLabelText('O que foi feito'), 'Aplicado')
    await usuario.click(screen.getByRole('button', { name: 'Finalizar operação' }))
    expect(aoConfirmar).toHaveBeenCalledWith('Aplicado', {})
  })

  it('custo inválido trava a finalização e diz o motivo', async () => {
    render(
      <FinalizarOperacaoDialog
        rotuloOperacao="Pulverização"
        enviando={false}
        erro={null}
        aoConfirmar={vi.fn()}
        aoFechar={vi.fn()}
      />,
    )
    const usuario = userEvent.setup()
    await usuario.type(screen.getByLabelText('O que foi feito'), 'Aplicado')
    await usuario.type(screen.getByLabelText('Custo da operação (R$)'), '-3')
    expect(screen.getByRole('alert')).toHaveTextContent('igual ou maior que zero')
    expect(screen.getByRole('button', { name: 'Finalizar operação' })).toBeDisabled()
  })

  it('com insumo do estoque, o resumo separa o custo informado, o dos insumos e o total', async () => {
    render(
      <FinalizarOperacaoDialog
        rotuloOperacao="Adubação"
        insumos={[
          {
            insumoId: 1,
            nome: 'Teste - Ureia',
            unidade: 'KG',
            quantidade: 50,
            saldo: 500,
            falta: 0,
            custoUnitario: 3.2,
            custo: 160,
            baixado: false,
          },
        ]}
        enviando={false}
        erro={null}
        aoConfirmar={vi.fn()}
        aoFechar={vi.fn()}
      />,
    )
    const usuario = userEvent.setup()
    const resumo = screen.getByRole('complementary', { name: 'Resumo da operação' })
    expect(resumo).toHaveTextContent('Sem custo informado')
    expect(resumo).toHaveTextContent('Insumos do estoque')
    expect(within(resumo).getByText('Custo total da operação')).toBeInTheDocument()
    expect(resumo).not.toHaveTextContent('Custo: Sem custo informado')

    await usuario.type(screen.getByLabelText('Custo da operação (R$)'), '10')
    expect(resumo).toHaveTextContent('R$ 10,00')
    expect(resumo).toHaveTextContent('R$ 160,00')
    expect(resumo).toHaveTextContent('R$ 170,00')
  })

  it('sem insumo, o resumo não mostra as linhas do estoque nem o total', () => {
    abrir()
    const resumo = screen.getByRole('complementary', { name: 'Resumo da operação' })
    expect(resumo).toHaveTextContent('Custo informado')
    expect(resumo).not.toHaveTextContent('Insumos do estoque')
    expect(resumo).not.toHaveTextContent('Custo total da operação')
  })
})
