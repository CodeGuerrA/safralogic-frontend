import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { CamadaAnalise } from '@/api/tipos'
import { DemaisResultados } from './DemaisResultados'

/* Amostra 122913/19 da UNISC (laudo real anonimizado do dataset-ouro, EXT-04). */
const UNISC: CamadaAnalise = {
  id: 15,
  rowIndex: 0,
  sampleLabel: '122913/19',
  phosphorus: 7.8,
  phosphorusMethod: 'MEHLICH_1',
  potassiumMethod: 'OTHER',
  sulfur: 18.8,
  boron: 0.68,
  copper: 3.6,
  iron: null,
  manganese: 30,
  zinc: 5.3,
}

describe('DemaisResultados', () => {
  it('mostra extratores e teores que a camada tem, na unidade do contrato', () => {
    render(<DemaisResultados camada={UNISC} />)

    expect(screen.getByText('Extrator do P').nextSibling).toHaveTextContent('Mehlich-1')
    expect(screen.getByText('Extrator do K').nextSibling).toHaveTextContent(
      'Outro, informado no laudo',
    )
    expect(screen.getByText('Boro (B)').nextSibling).toHaveTextContent('0,68 mg/dm³')
    // Fe impresso em % não é gravado: não aparece como se fosse zero.
    expect(screen.queryByText('Ferro (Fe)')).not.toBeInTheDocument()
  })

  it('camada lida antes da EXT-07 não mostra a seção', () => {
    const { container } = render(
      <DemaisResultados camada={{ id: 1, rowIndex: 0, phosphorus: 8 }} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('textura em porcentagem junto do número', () => {
    render(
      <DemaisResultados
        camada={{ id: 2, rowIndex: 0, sandPercent: 28, siltPercent: 20 }}
      />,
    )
    expect(screen.getByText('Areia').nextSibling).toHaveTextContent('28%')
  })
})
