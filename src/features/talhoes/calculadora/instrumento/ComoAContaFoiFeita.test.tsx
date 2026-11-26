import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'
import { ComoAContaFoiFeita } from './ComoAContaFoiFeita'

const PASSOS: PassoCalculo[] = [
  {
    label: 'CTC a pH 7,0 (T)',
    formula: 'T = SB + (H+Al)',
    substitution: '4 + 6 = 10,00',
    result: 10,
    unit: 'cmolc/dm³',
    reference: 'Embrapa (2017), item 6.4',
  },
  {
    label: 'Necessidade de calagem (NC)',
    formula: 'NC = T × (V2 − V1) / 100 × f',
    substitution: '10 × (70 − 40) / 100 × 1,25 = 3,75',
    result: 3.75,
    unit: 't/ha',
    reference: 'Circular Técnica 33 (Embrapa Cerrados)',
  },
]

const METODO: ReferenciaMetodo = {
  code: 'LIMING_BASE_SATURATION',
  name: 'Necessidade de calagem pelo método da saturação por bases',
  formula: 'NC (t/ha) = T x (V2 - V1) / 100 x f',
  source: 'SOUSA, D. M. G. de; LOBATO, E. Circular Técnica 33, 1996.',
  assumptions: ['A NC vale para a camada de 0-20 cm em área total'],
}

function recibo() {
  return within(screen.getByRole('list', { name: /Passo a passo/ })).getAllByRole('listitem')
}

describe('ComoAContaFoiFeita', () => {
  it('recibo_mostraSoONomeEOResultadoDeCadaPasso', () => {
    render(<ComoAContaFoiFeita passos={PASSOS} metodo={METODO} />)

    const linhas = recibo()
    expect(linhas).toHaveLength(2)
    expect(linhas[1]).toHaveTextContent('Necessidade de calagem (NC)')
    expect(linhas[1]).toHaveTextContent('3,75')
    expect(linhas[1]).toHaveTextContent('t/ha')
    // A fórmula e a conta ficam dobradas, não no recibo.
    expect(linhas[1]).not.toHaveTextContent('NC = T × (V2 − V1)')
  })

  it('verAConta_dobraEDesdobra_comAriaExpandedEControls', async () => {
    render(<ComoAContaFoiFeita passos={PASSOS} metodo={METODO} />)
    const botao = screen.getByRole('button', { name: 'Ver a conta' })
    expect(botao).toHaveAttribute('aria-expanded', 'false')
    const conta = document.getElementById(botao.getAttribute('aria-controls')!)!
    expect(conta).toHaveAttribute('inert')

    await userEvent.click(botao)

    expect(botao).toHaveAttribute('aria-expanded', 'true')
    expect(conta).not.toHaveAttribute('inert')
    expect(conta).toHaveTextContent('NC = T × (V2 − V1) / 100 × f')
    expect(conta).toHaveTextContent('Com os números10 × (70 − 40) / 100 × 1,25')
    expect(conta).toHaveTextContent('De onde vêmT do passo 1; V2 informado')
    expect(conta).toHaveTextContent('Circular Técnica 33 (Embrapa Cerrados)')
  })

  it('semPassos_dizQueOsPassosApareceComOResultado', () => {
    render(<ComoAContaFoiFeita passos={[]} metodo={null} />)

    expect(screen.getByText(/Os passos da conta aparecem quando houver resultado/)).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: /Passo a passo/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver a conta' })).not.toBeInTheDocument()
  })

  it('fonteEPremissas_ficamDentroDaDobra', () => {
    render(<ComoAContaFoiFeita passos={PASSOS} metodo={METODO} />)

    expect(screen.getByText('A NC vale para a camada de 0-20 cm em área total')).toBeInTheDocument()
    expect(screen.getByText(/Circular Técnica 33, 1996/)).toBeInTheDocument()
    expect(screen.getByText('Fonte e premissas')).toBeInTheDocument()
  })

  /* Só a linha cuja conta mudou é destacada; as iguais ficam paradas. */
  it('recalculo_destacaSoAsLinhasQueMudaram', () => {
    const { rerender } = render(<ComoAContaFoiFeita passos={PASSOS} metodo={METODO} />)

    const novos = [
      PASSOS[0]!,
      { ...PASSOS[1]!, substitution: '10 × (70 − 40) / 100 × 1,1765 = 3,5294 → 3,53' },
    ]
    rerender(<ComoAContaFoiFeita passos={novos} metodo={METODO} />)

    const linhas = recibo()
    expect(linhas[0]).not.toHaveAttribute('data-alterado')
    expect(linhas[1]).toHaveAttribute('data-alterado')
  })

  /* Arredondou: o número da direita é o arredondado, e "Valor exato" (na dobra) diz de onde veio. */
  it('arredondamento_apareceExplicadoNaDobra', () => {
    render(
      <ComoAContaFoiFeita
        passos={[
          { ...PASSOS[1]!, substitution: '10 × (70 − 40) / 100 × 1,1765 = 3,5295 → 3,53' },
        ]}
        metodo={METODO}
      />,
    )

    expect(recibo()[0]).toHaveTextContent('3,53t/ha')
    expect(screen.getByText(/3,5295, arredondado para 3,53 \(NBR 5891\)/)).toBeInTheDocument()
  })

  it('legenda_explicaAsLetrasUsadasNasFormulas', () => {
    render(<ComoAContaFoiFeita passos={PASSOS} metodo={METODO} />)

    expect(screen.getByText('O que significa cada letra')).toBeInTheDocument()
    expect(screen.getByText('CTC a pH 7,0')).toBeInTheDocument()
    expect(screen.getByText('Saturação desejada')).toBeInTheDocument()
  })

  /* Passo de 180 caracteres: o nome quebra e o número fica à direita, sem quebrar. */
  it('passoComNomeLongo_numeroNaoQuebra', () => {
    const longo = 'Dose corrigida pela profundidade de incorporação, ' + 'pela fração da superfície coberta '.repeat(4)
    render(<ComoAContaFoiFeita passos={[{ ...PASSOS[1]!, label: longo }]} metodo={METODO} />)

    const numero = screen.getByText('3,75').closest('p')!
    expect(numero.className).toMatch(/whitespace-nowrap/)
    expect(numero.className).toMatch(/shrink-0/)
  })
})
