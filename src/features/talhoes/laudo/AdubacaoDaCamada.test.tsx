import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import { AdubacaoDaCamada } from './AdubacaoDaCamada'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

describe('AdubacaoDaCamada', () => {
  beforeEach(() => vi.resetAllMocks())

  /* INT-03: pede a produtividade, manda o que o agrônomo escolheu e mostra dose, faixa e motivo. */
  it('calcula com a produtividade e mostra dose, faixa e o motivo sem dose', async () => {
    api.calcularAdubacaoCamada.mockResolvedValue({
      region: 'MINAS_GERAIS',
      manual: '5ª Aproximação (CFSEMG, 1999)',
      crop: 'CORN',
      cropLabel: 'Milho',
      doses: [
        { nutrient: 'N', nutrientLabel: 'N', stage: 'Plantio', minimum: 10, maximum: 20 },
        {
          nutrient: 'N',
          nutrientLabel: 'N',
          stage: 'Cobertura',
          minimum: 80,
          maximum: 80,
        },
        {
          nutrient: 'K2O',
          nutrientLabel: 'K₂O',
          stage: 'Plantio',
          reason: 'Classe muito boa: só reposição.',
        },
      ],
      assumptions: [],
    })

    renderComProviders(<AdubacaoDaCamada analiseId={15} camadaId={22} />)
    await userEvent.type(screen.getByLabelText('Produtividade esperada (t/ha)'), '7,5')
    await userEvent.selectOptions(
      screen.getByLabelText('Cultura antecedente (milho)'),
      'LEGUME',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Calcular adubação' }))

    expect(api.calcularAdubacaoCamada).toHaveBeenCalledWith(15, 22, {
      expectedYield: 7.5,
      croppingOrder: null,
      previousCrop: 'LEGUME',
    })
    expect(
      within(await screen.findByRole('listitem', { name: 'N, Plantio' })).getByText(
        '10 a 20 kg/ha',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('listitem', { name: 'N, Cobertura' })).getByText(
        '80 kg/ha',
      ),
    ).toBeInTheDocument()
    const potassio = screen.getByRole('listitem', { name: 'K₂O, Plantio' })
    expect(within(potassio).getByText('Sem dose')).toBeInTheDocument()
    expect(
      within(potassio).getByText('Classe muito boa: só reposição.'),
    ).toBeInTheDocument()
    expect(screen.getByText('5ª Aproximação (CFSEMG, 1999)')).toBeInTheDocument()
  })

  it('sem produtividade, pede antes de chamar o backend', async () => {
    renderComProviders(<AdubacaoDaCamada analiseId={15} camadaId={22} />)

    await userEvent.click(screen.getByRole('button', { name: 'Calcular adubação' }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Informe a produtividade esperada',
    )
    expect(api.calcularAdubacaoCamada).not.toHaveBeenCalled()
  })
})
