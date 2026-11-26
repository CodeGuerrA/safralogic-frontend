import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Visor } from './Visor'
import { MENSAGEM_DE_FALHA_DO_CALCULO } from './useCalculoAoVivo'

const PRONTO = {
  metodo: 'Calagem pela saturação por bases',
  principal: { rotulo: 'Dose a aplicar', valor: '5.62', unidade: 't/ha' },
  secundarias: [
    { rotulo: 'Total na área', valor: '67.44', unidade: 't' },
    { rotulo: 'NC do manual', valor: '3.75', unidade: 't/ha' },
  ],
  pendencias: [],
  totalExigidos: 7,
  substantivo: 'teores' as const,
  corrigir: [],
  avisos: [],
  desatualizado: false,
  erro: null,
}

describe('Visor', () => {
  it('pronto_mostraONumeroPrincipalEmPtBrComUnidadeEOTotalNaArea', () => {
    render(<Visor {...PRONTO} />)

    const visor = screen.getByRole('region', { name: /Calagem pela saturação por bases/ })
    expect(within(visor).getByText('5,62')).toBeInTheDocument()
    expect(
      within(visor).getByText('t/ha', { selector: '[data-principal-unidade]' }),
    ).toBeInTheDocument()
    expect(within(visor).getByText('Total na área: 67,44 t')).toBeInTheDocument()
  })

  /* Total grande com separador de milhar pt-BR, nunca truncado. */
  it('totalGrande_usaSeparadorDeMilharEMantemAEscala', () => {
    render(
      <Visor
        {...PRONTO}
        principal={{ rotulo: 'Dose a aplicar', valor: '120.55', unidade: 't/ha' }}
        secundarias={[{ rotulo: 'Total na área', valor: '482200.0', unidade: 't' }]}
      />,
    )

    expect(screen.getByText('120,55')).toBeInTheDocument()
    expect(screen.getByText('Total na área: 482.200,0 t')).toBeInTheDocument()
  })

  /* Estado incompleto: a contagem do que falta e um link por campo, em vez de zero ou número velho. */
  it('entradaIncompleta_contaOQueFaltaELevaOFocoAoCampo', async () => {
    document.body.insertAdjacentHTML('beforeend', '<input id="calcario-prnt" />')
    render(
      <Visor
        {...PRONTO}
        principal={null}
        secundarias={[]}
        pendencias={[
          { rotulo: 'PRNT do calcário', campoId: 'calcario-prnt' },
          { rotulo: 'saturação desejada (V2)', campoId: null },
        ]}
        totalExigidos={7}
      />,
    )

    expect(screen.getByText('Faltam 2 de 7 teores')).toBeInTheDocument()
    expect(screen.queryByText('5,62')).not.toBeInTheDocument()
    expect(screen.queryByText('—')).not.toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'PRNT do calcário' })
    Element.prototype.scrollIntoView = vi.fn()
    await userEvent.click(link)
    expect(document.getElementById('calcario-prnt')).toHaveFocus()
    // Sem campo na tela, o item é só texto.
    expect(screen.queryByRole('link', { name: 'saturação desejada (V2)' })).not.toBeInTheDocument()
    document.getElementById('calcario-prnt')?.remove()
  })

  it('umTeorFaltando_usaOSingular', () => {
    render(
      <Visor
        {...PRONTO}
        principal={null}
        secundarias={[]}
        pendencias={[{ rotulo: 'cálcio (Ca)', campoId: null }]}
        totalExigidos={4}
      />,
    )

    expect(screen.getByText('Falta 1 de 4 teores')).toBeInTheDocument()
  })

  it('recalculando_marcaOcupadoEDizRecalculandoSemEsmaecerOTexto', () => {
    render(<Visor {...PRONTO} desatualizado />)

    expect(screen.getByRole('region', { name: /Calagem/ })).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByText('Recalculando')).toBeInTheDocument()
    expect(screen.getByText('5,62').parentElement!.className).not.toMatch(/opacity-(?!100)/)
  })

  /* B1: a falha técnica vira frase com saída; nunca o texto cru. */
  it('falhaTecnica_mostraAFraseETentarDeNovo', async () => {
    const aoTentarDeNovo = vi.fn()
    render(
      <Visor
        {...PRONTO}
        principal={null}
        erro={MENSAGEM_DE_FALHA_DO_CALCULO}
        aoTentarDeNovo={aoTentarDeNovo}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não deu para calcular agora. Seus valores estão guardados.',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(aoTentarDeNovo).toHaveBeenCalledTimes(1)
  })

  it('erroDaRegra_mostraAMensagemDaApiSemBotaoDeTentarDeNovo', () => {
    render(<Visor {...PRONTO} principal={null} erro="O PRNT deve ser maior que zero" />)

    expect(screen.getByRole('alert')).toHaveTextContent('O PRNT deve ser maior que zero')
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument()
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

  /* M5: durante o recálculo a frase fica como estava; só muda quando o número novo chega. */
  it('recalculando_naoReanunciaOMesmoNumero', () => {
    const { rerender } = render(<Visor {...PRONTO} />)
    rerender(
      <Visor
        {...PRONTO}
        desatualizado
        principal={{ rotulo: 'Dose a aplicar', valor: '3.53', unidade: 't/ha' }}
      />,
    )

    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent(
      /^Dose a aplicar: 5,62 t\/ha$/,
    )

    rerender(
      <Visor
        {...PRONTO}
        principal={{ rotulo: 'Dose a aplicar', valor: '3.53', unidade: 't/ha' }}
      />,
    )
    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent(
      /^Dose a aplicar: 3,53 t\/ha$/,
    )
  })

  /* A nota diz o que o número significa: "Não precisa de calagem…", "adequado, faixa 8 a 16". */
  it('notaDaLeitura_apareceJuntoDoNumeroEEntraNoAnuncio', () => {
    render(
      <Visor
        {...PRONTO}
        principal={{
          rotulo: 'Dose a aplicar',
          valor: '0.00',
          unidade: 't/ha',
          nota: 'Não precisa de calagem: a saturação já está no alvo.',
        }}
        secundarias={[
          { rotulo: 'Relação Ca/K', valor: '12.0', nota: 'adequado, faixa 8 a 16' },
        ]}
      />,
    )

    expect(screen.getByText(/Não precisa de calagem/, { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('adequado, faixa 8 a 16')).toBeInTheDocument()
    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent(
      /^Dose a aplicar: 0,00 t\/ha\. Não precisa de calagem/,
    )
  })

  /* Aviso que muda a recomendação (método de outra região, solo pouco tamponado) vem no resultado, em texto. */
  it('avisosDoBackend_aparecemNoResultado', () => {
    render(<Visor {...PRONTO} avisos={['O método SMP é o oficial do RS e de SC.']} />)

    expect(screen.getByRole('list', { name: 'Avisos do cálculo' })).toHaveTextContent(
      'O método SMP é o oficial do RS e de SC.',
    )
  })

  it('campoInvalido_pedeCorrecaoComLinkEmVezDeMostrarNumero', () => {
    render(
      <Visor
        {...PRONTO}
        principal={null}
        secundarias={[]}
        pendencias={[{ rotulo: 'PRNT do calcário', campoId: 'calcario-prnt' }]}
        corrigir={[{ rotulo: 'profundidade de incorporação (PF)', campoId: 'calcario-profundidade' }]}
      />,
    )

    expect(screen.getByText('Corrija')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'profundidade de incorporação (PF)' }),
    ).toHaveAttribute('href', '#calcario-profundidade')
  })
})
