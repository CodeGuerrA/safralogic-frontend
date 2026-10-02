import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import type { InterpretacaoCamada } from '@/api/tipos'
import { ClassesDaCamada } from './ClassesDaCamada'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

const PREMISSA_PROFUNDIDADE =
  'Profundidade não informada: usada a tabela da camada de 0 a 20 cm.'

/* Resposta real do endpoint para o laudo AGROLAB (Cerrado), com o m% sem Al lido. */
const MANUAL_CERRADO =
  'Cerrado: correção do solo e adubação, 2ª ed. (Sousa & Lobato, eds.; Embrapa Informação Tecnológica, 2004)'

const CERRADO: InterpretacaoCamada = {
  region: 'CERRADO',
  manual: MANUAL_CERRADO,
  attributes: [
    {
      attribute: 'POTASSIUM',
      label: 'Potássio (K)',
      status: 'AVAILABLE',
      value: 94,
      unitSymbol: 'mg/dm³',
      className: 'Alto',
      position: 4,
      scale: ['Baixo', 'Médio', 'Adequado', 'Alto'],
      source:
        'Sousa & Lobato (2004), Cerrado: correção do solo e adubação, Anexo 6, Tabela 12',
      assumptions: [
        'Considera o K extraído por Mehlich-1, o extrator padrão do manual: o laudo não informa o extrator.',
        PREMISSA_PROFUNDIDADE,
      ],
    },
    {
      attribute: 'CALCIUM',
      label: 'Cálcio (Ca)',
      status: 'AVAILABLE',
      value: 1.95,
      unitSymbol: 'cmolc/dm³',
      className: 'Adequado',
      position: 2,
      scale: ['Baixo', 'Adequado', 'Alto'],
      source:
        'Sousa & Lobato (2004), Cerrado: correção do solo e adubação, Anexo 6, Tabela 3',
      assumptions: [PREMISSA_PROFUNDIDADE],
    },
    {
      attribute: 'ALUMINUM_SATURATION',
      label: 'Saturação por alumínio (m%)',
      status: 'NOT_AVAILABLE',
      value: null,
      unitSymbol: '%',
      scale: [],
      assumptions: [],
      reason: 'O laudo não traz o Al trocável para calcular o m%.',
    },
  ],
}

describe('ClassesDaCamada', () => {
  beforeEach(() => vi.resetAllMocks())

  /* INT-01: a classe com o nome do manual, a posição na escala e a fonte de cada linha. */
  it('mostra a classe, a escala e a fonte de cada atributo', async () => {
    api.obterInterpretacaoCamada.mockResolvedValue(CERRADO)

    renderComProviders(
      <ClassesDaCamada analiseId={14} camadaId={11} desatualizada={false} />,
    )

    const potassio = await screen.findByRole('listitem', { name: /Potássio/ })
    expect(within(potassio).getByText('Alto')).toBeInTheDocument()
    expect(within(potassio).getByText('94 mg/dm³')).toBeInTheDocument()
    expect(within(potassio).getByText(/4ª de 4 classes/)).toBeInTheDocument()
    expect(within(potassio).getByText(/Tabela 12/)).toBeInTheDocument()
    expect(screen.getByText(MANUAL_CERRADO)).toBeInTheDocument()
    expect(api.obterInterpretacaoCamada).toHaveBeenCalledWith(14, 11)
  })

  it('sem classe, diz por quê em vez de chutar uma', async () => {
    api.obterInterpretacaoCamada.mockResolvedValue(CERRADO)

    renderComProviders(
      <ClassesDaCamada analiseId={14} camadaId={11} desatualizada={false} />,
    )

    const m = await screen.findByRole('listitem', { name: /Saturação por alumínio/ })
    expect(within(m).getByText('Sem classe')).toBeInTheDocument()
    expect(
      within(m).getByText('O laudo não traz o Al trocável para calcular o m%.'),
    ).toBeInTheDocument()
  })

  /* A premissa repetida em várias linhas aparece uma vez só. */
  it('junta as premissas sem repetir', async () => {
    api.obterInterpretacaoCamada.mockResolvedValue(CERRADO)

    renderComProviders(
      <ClassesDaCamada analiseId={14} camadaId={11} desatualizada={false} />,
    )

    const premissas = await screen.findByRole('list', { name: 'O que foi assumido' })
    expect(within(premissas).getAllByRole('listitem')).toHaveLength(2)
    expect(within(premissas).getByText(PREMISSA_PROFUNDIDADE)).toBeInTheDocument()
  })

  it('avisa que mostra os valores salvos enquanto há alteração não salva', async () => {
    api.obterInterpretacaoCamada.mockResolvedValue(CERRADO)

    renderComProviders(<ClassesDaCamada analiseId={14} camadaId={11} desatualizada />)

    expect(await screen.findByText(/Salve para classificar de novo/)).toBeInTheDocument()
  })

  it('camada toda sem classe pelo mesmo motivo diz o motivo uma vez', async () => {
    const motivo =
      'O manual da região só classifica a camada de 0 a 20 cm, e esta começa em 20 cm ou mais.'
    api.obterInterpretacaoCamada.mockResolvedValue({
      region: 'MINAS_GERAIS',
      attributes: CERRADO.attributes.map((a) => ({
        ...a,
        status: 'NOT_AVAILABLE' as const,
        className: null,
        position: null,
        scale: [],
        assumptions: [],
        reason: motivo,
      })),
    })

    renderComProviders(
      <ClassesDaCamada analiseId={14} camadaId={12} desatualizada={false} />,
    )

    expect(
      await screen.findByText(`Sem classe nesta camada. ${motivo}`),
    ).toBeInTheDocument()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('porcentagem junto do número, como na conferência', async () => {
    api.obterInterpretacaoCamada.mockResolvedValue({
      region: 'MINAS_GERAIS',
      attributes: [
        {
          attribute: 'BASE_SATURATION',
          label: 'Saturação por bases (V%)',
          status: 'AVAILABLE',
          value: 33.6,
          unitSymbol: '%',
          className: 'Baixo',
          position: 2,
          scale: ['Muito baixo', 'Baixo', 'Médio', 'Bom', 'Muito bom'],
          source: 'Quadro 5.2',
          assumptions: [],
        },
      ],
    })

    renderComProviders(
      <ClassesDaCamada analiseId={14} camadaId={11} desatualizada={false} />,
    )

    expect(await screen.findByText('33,6%')).toBeInTheDocument()
  })

  /* INT-01 resto: S e micros que o laudo não traz viram uma frase, não seis linhas "sem classe". */
  it('junta numa frase o que o laudo não traz', async () => {
    const semValor = (attribute: 'SULFUR' | 'ZINC', label: string) => ({
      attribute,
      label,
      status: 'NOT_AVAILABLE' as const,
      value: null,
      scale: [],
      assumptions: [],
      reason: 'O laudo não traz este micronutriente em mg/dm³.',
    })
    api.obterInterpretacaoCamada.mockResolvedValue({
      ...CERRADO,
      attributes: [
        ...CERRADO.attributes,
        semValor('SULFUR', 'Enxofre (S)'),
        semValor('ZINC', 'Zinco (Zn)'),
      ],
    } as InterpretacaoCamada)

    renderComProviders(
      <ClassesDaCamada analiseId={14} camadaId={11} desatualizada={false} />,
    )

    expect(
      await screen.findByText('O laudo não traz Enxofre (S) e Zinco (Zn).'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('listitem', { name: 'Zinco (Zn)' })).not.toBeInTheDocument()
    // O m% sem Al continua na lista, com o motivo.
    expect(
      screen.getByRole('listitem', { name: /Saturação por alumínio/ }),
    ).toBeInTheDocument()
  })

  it('falha na busca oferece tentar de novo', async () => {
    api.obterInterpretacaoCamada
      .mockRejectedValueOnce(new Error('rede'))
      .mockResolvedValueOnce(CERRADO)

    renderComProviders(
      <ClassesDaCamada analiseId={14} camadaId={11} desatualizada={false} />,
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('listitem', { name: /Potássio/ })).toBeInTheDocument()
  })
})
