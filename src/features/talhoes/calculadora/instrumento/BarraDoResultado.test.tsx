import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BarraDoResultado } from './BarraDoResultado'

const SALVAR = {
  podeSalvar: true,
  salvando: false,
  salvo: false,
  erro: null,
  aoSalvar: () => undefined,
}

const PRONTA = {
  principal: { rotulo: 'Dose a aplicar', valor: '5.62', unidade: 't/ha' },
  faltam: 0,
  totalExigidos: 7,
  substantivo: 'teores' as const,
  erro: null,
  salvar: SALVAR,
  visivel: true,
}

describe('BarraDoResultado', () => {
  it('comNumero_mostraRotuloValorEmPtBrEUnidade', () => {
    render(<BarraDoResultado {...PRONTA} />)

    const barra = screen.getByRole('region', { name: 'Resultado e salvar' })
    expect(within(barra).getByText('Dose a aplicar')).toBeInTheDocument()
    expect(within(barra).getByText('5,62 t/ha')).toBeInTheDocument()
  })

  it('semUnidade_naoDeixaEspacoSobrando', () => {
    render(
      <BarraDoResultado
        {...PRONTA}
        principal={{ rotulo: 'Soma de bases', valor: '4.1' }}
      />,
    )

    expect(screen.getByText('4,1')).toBeInTheDocument()
  })

  it('faltandoDado_contaOQueFaltaNoPlural', () => {
    render(<BarraDoResultado {...PRONTA} principal={null} faltam={3} />)

    expect(screen.getByText('Resultado')).toBeInTheDocument()
    expect(screen.getByText('Faltam 3 de 7 teores')).toBeInTheDocument()
  })

  it('faltandoUmDado_usaOSingularEOSubstantivoDoMetodo', () => {
    render(<BarraDoResultado {...PRONTA} principal={null} faltam={1} substantivo="dados" />)

    expect(screen.getByText('Falta 1 de 7 dados')).toBeInTheDocument()
  })

  it('nadaFaltandoSemNumero_avisaQueEstaCalculando', () => {
    render(<BarraDoResultado {...PRONTA} principal={null} faltam={0} />)

    expect(screen.getByText('Calculando…')).toBeInTheDocument()
  })

  it('comErro_naoMostraNumeroVelhoNemContagem', () => {
    render(<BarraDoResultado {...PRONTA} faltam={2} erro="Não foi possível calcular." />)

    expect(screen.getByText('Sem cálculo')).toBeInTheDocument()
    expect(screen.queryByText('5,62 t/ha')).not.toBeInTheDocument()
    expect(screen.queryByText(/Faltam/)).not.toBeInTheDocument()
  })

  it('oResumoFicaOcultoParaOLeitorDeTela_eOBotaoSalvarContinuaAcessivel', () => {
    render(<BarraDoResultado {...PRONTA} />)

    expect(screen.getByRole('button', { name: 'Salvar no histórico' })).toBeEnabled()
    expect(screen.getByText('5,62 t/ha').closest('p')).toHaveAttribute('aria-hidden', 'true')
  })

  it('salvar_chamaOAoSalvarEDesabilitaQuandoNaoPodeSalvar', async () => {
    const aoSalvar = vi.fn()
    const { rerender } = render(<BarraDoResultado {...PRONTA} salvar={{ ...SALVAR, aoSalvar }} />)

    await userEvent.click(screen.getByRole('button', { name: 'Salvar no histórico' }))
    expect(aoSalvar).toHaveBeenCalledTimes(1)

    rerender(<BarraDoResultado {...PRONTA} salvar={{ ...SALVAR, podeSalvar: false, aoSalvar }} />)
    expect(screen.getByRole('button', { name: 'Salvar no histórico' })).toBeDisabled()
  })

  it('erroAoSalvar_apareceNaBarraComRoleAlert', () => {
    render(
      <BarraDoResultado {...PRONTA} salvar={{ ...SALVAR, erro: 'Não foi possível salvar.' }} />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível salvar.')
  })

  it('visivel_controlaOEstadoEATornaABarraInerteQuandoEscondida', () => {
    const { rerender } = render(<BarraDoResultado {...PRONTA} visivel />)
    const barra = screen.getByRole('region', { name: 'Resultado e salvar', hidden: true })
    expect(barra).toHaveAttribute('data-visivel', 'true')
    expect(barra).not.toHaveAttribute('inert')

    rerender(<BarraDoResultado {...PRONTA} visivel={false} />)
    const escondida = screen.getByRole('region', { name: 'Resultado e salvar', hidden: true })
    expect(escondida).toHaveAttribute('data-visivel', 'false')
    expect(escondida).toHaveAttribute('inert')
  })
})
