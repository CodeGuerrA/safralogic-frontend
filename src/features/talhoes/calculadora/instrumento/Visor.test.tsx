import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { Visor } from './Visor'

const PRONTO = {
  metodo: 'Calagem pela saturação por bases',
  principal: { rotulo: 'Dose a aplicar', valor: '5.62', unidade: 't/ha' },
  secundarias: [
    { rotulo: 'Total do talhão', valor: '67.44', unidade: 't' },
    { rotulo: 'NC do manual', valor: '3.75', unidade: 't/ha' },
  ],
  pendencias: [],
  desatualizado: false,
  erro: null,
}

describe('Visor', () => {
  it('pronto_mostraONumeroPrincipalEmPtBrComUnidade', () => {
    render(<Visor {...PRONTO} />)

    const visor = screen.getByRole('region', { name: /Calagem pela saturação por bases/ })
    expect(within(visor).getByText('5,62')).toBeInTheDocument()
    expect(
      within(visor).getByText('t/ha', { selector: '[data-principal-unidade]' }),
    ).toBeInTheDocument()
    expect(within(visor).getByText('Total do talhão')).toBeInTheDocument()
    expect(within(visor).getByText('67,44')).toBeInTheDocument()
  })

  /* Estado incompleto: diz o que falta em vez de mostrar zero ou um número velho. */
  it('entradaIncompleta_listaOQueFaltaSemNumero', () => {
    render(
      <Visor
        {...PRONTO}
        principal={null}
        secundarias={[]}
        pendencias={['PRNT do calcário', 'saturação desejada (V2)']}
      />,
    )

    expect(screen.getByText(/Falta informar/)).toHaveTextContent(
      'Falta informar: PRNT do calcário, saturação desejada (V2)',
    )
    expect(screen.queryByText('5,62')).not.toBeInTheDocument()
  })

  it('recalculando_marcaOcupadoParaLeitorDeTela', () => {
    render(<Visor {...PRONTO} desatualizado />)

    expect(screen.getByRole('region', { name: /Calagem/ })).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })

  it('erroDoCalculo_avisaComAMensagemDoBackend', () => {
    render(<Visor {...PRONTO} principal={null} erro="O PRNT deve ser maior que zero" />)

    expect(screen.getByRole('alert')).toHaveTextContent('O PRNT deve ser maior que zero')
  })

  /*
   * Na troca de número o valor que sai e o que entra coexistem por ~120 ms. O
   * leitor de tela só pode ouvir o atual, com a unidade — nunca "5,62 3,53".
   */
  it('regiaoAnunciada_contemSoOValorAtualComUnidade', () => {
    const { rerender } = render(<Visor {...PRONTO} />)
    rerender(
      <Visor
        {...PRONTO}
        principal={{ rotulo: 'Dose a aplicar', valor: '3.53', unidade: 't/ha' }}
      />,
    )

    const anunciado = document.querySelector('[aria-live="polite"]')
    expect(anunciado).toHaveTextContent(/^Dose a aplicar: 3,53 t\/ha$/)
  })
})
