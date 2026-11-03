import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'
import { Fita } from './Fita'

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

describe('Fita', () => {
  it('imprimeCadaPassoNumeradoComFormulaNumerosEFonte', () => {
    render(<Fita passos={PASSOS} metodo={METODO} desatualizado={false} />)

    const linhas = within(
      screen.getByRole('list', { name: /Passo a passo/ }),
    ).getAllByRole('listitem')
    expect(linhas).toHaveLength(2)
    expect(linhas[1]).toHaveTextContent('2')
    expect(linhas[1]).toHaveTextContent('Necessidade de calagem (NC)')
    expect(linhas[1]).toHaveTextContent('NC = T × (V2 − V1) / 100 × f')
    expect(linhas[1]).toHaveTextContent('Com os números10 × (70 − 40) / 100 × 1,25')
    expect(linhas[1]).toHaveTextContent('3,75')
    expect(linhas[1]).toHaveTextContent('De onde vêmT do passo 1; V2 informado')
    expect(linhas[1]).toHaveTextContent('t/ha')
    expect(linhas[1]).toHaveTextContent('Circular Técnica 33 (Embrapa Cerrados)')
  })

  it('semPassos_dizQueAContaApareceComOResultado', () => {
    render(<Fita passos={[]} metodo={null} desatualizado={false} />)

    expect(screen.getByText(/A conta aparece aqui, passo a passo/)).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: /Passo a passo/ })).not.toBeInTheDocument()
  })

  it('premissasEFonteCompleta_ficamNoRodapeDaFita', () => {
    render(<Fita passos={PASSOS} metodo={METODO} desatualizado={false} />)

    expect(
      screen.getByText('A NC vale para a camada de 0-20 cm em área total'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Circular Técnica 33, 1996/)).toBeInTheDocument()
  })

  /* Só a linha cuja conta mudou é destacada; as iguais ficam paradas. */
  it('recalculo_destacaSoAsLinhasQueMudaram', () => {
    const { rerender } = render(
      <Fita passos={PASSOS} metodo={METODO} desatualizado={false} />,
    )

    const novos = [
      PASSOS[0]!,
      { ...PASSOS[1]!, substitution: '10 × (70 − 40) / 100 × 1,1765 = 3,5294 → 3,53' },
    ]
    rerender(<Fita passos={novos} metodo={METODO} desatualizado={false} />)

    const linhas = within(
      screen.getByRole('list', { name: /Passo a passo/ }),
    ).getAllByRole('listitem')
    expect(linhas[0]).not.toHaveAttribute('data-alterado')
    expect(linhas[1]).toHaveAttribute('data-alterado')
  })

  /* Arredondou: o número da direita é o arredondado, e "Valor exato" diz de onde veio. */
  it('arredondamento aparece explicado, com o arredondado na coluna do resultado', () => {
    render(
      <Fita
        passos={[
          {
            ...PASSOS[1]!,
            substitution: '10 × (70 − 40) / 100 × 1,1765 = 3,5295 → 3,53',
          },
        ]}
        metodo={METODO}
        desatualizado={false}
      />,
    )

    const linha = within(
      screen.getByRole('list', { name: /Passo a passo/ }),
    ).getByRole('listitem')
    expect(linha).toHaveTextContent('3,53t/ha')
    expect(linha).toHaveTextContent('Valor exato3,5295, arredondado para 3,53 (NBR 5891)')
  })

  /* Como o total de um recibo: o número que vale, separado no pé da fita. */
  it('resultado final fica destacado no pé, com a nota', () => {
    render(
      <Fita
        passos={PASSOS}
        metodo={METODO}
        desatualizado={false}
        total={{
          rotulo: 'Dose a aplicar',
          valor: '3.75',
          unidade: 't/ha',
          nota: 'Aplicar em área total.',
        }}
      />,
    )

    expect(screen.getByText('Resultado')).toBeInTheDocument()
    expect(screen.getByText('Dose a aplicar')).toBeInTheDocument()
    expect(screen.getByText('Aplicar em área total.')).toBeInTheDocument()
  })

  it('legenda explica as letras usadas nas fórmulas', () => {
    render(<Fita passos={PASSOS} metodo={METODO} desatualizado={false} />)

    expect(screen.getByText('O que significa cada letra')).toBeInTheDocument()
    expect(screen.getByText('CTC a pH 7,0')).toBeInTheDocument()
    expect(screen.getByText('Saturação desejada')).toBeInTheDocument()
  })
})
