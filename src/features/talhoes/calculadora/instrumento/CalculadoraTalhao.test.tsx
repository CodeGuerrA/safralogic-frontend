import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import type { CamadaAnalise, RecomendacaoCalagem } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { CalculadoraTalhao } from './CalculadoraTalhao'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

const METODO = {
  code: 'LIMING_BASE_SATURATION' as const,
  name: 'Calagem pela saturação por bases',
  formula: 'NC = T × (V2 − V1) / PRNT',
  source: 'Embrapa (2004)',
  assumptions: [],
}

const CALAGEM: RecomendacaoCalagem = {
  currentBaseSaturation: '40.0',
  targetBaseSaturation: '60.0',
  totalCec: '10.00',
  correctionFactor: '1.18',
  referenceDosePerHectareTons: '3.00',
  dosePerHectareTons: '3.00',
  totalTons: '37.50',
  steps: [
    {
      label: 'Necessidade de calagem',
      formula: 'NC = T × (V2 − V1) / PRNT',
      substitution: '10 × (60 − 40) / 66,6667 = 3,00',
      result: '3.00',
      unit: 't/ha',
      reference: 'Embrapa (2004)',
    },
  ],
  method: METODO,
}

function renderizar() {
  return renderComProviders(
    <CalculadoraTalhao
      talhaoId={7}
      areaTalhao={12.5}
      uf="GO"
      metodosDaRegiao={['calagem']}
    />,
  )
}

/** A calagem pelo índice SMP: o grupo "Calagem" e, nele, o segmento "Índice SMP". */
async function escolherSmp(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(screen.getByRole('radio', { name: /^Calagem/ }))
  await usuario.click(screen.getByRole('radio', { name: 'Índice SMP' }))
}

async function digitarAmostra(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(screen.getByRole('textbox', { name: /^Cálcio/ }), '2,5')
  await usuario.type(screen.getByRole('textbox', { name: /^Magnésio/ }), '1,2')
  await usuario.type(screen.getByRole('textbox', { name: /^Potássio/ }), '0,3')
  await usuario.type(screen.getByRole('textbox', { name: /^Acidez potencial/ }), '6')
}

describe('CalculadoraTalhao', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.listarAnalisesSolo.mockResolvedValue([])
    api.listarFaixasPlausiveis.mockResolvedValue([
      { attribute: 'POTASSIUM', minimum: '0', maximum: '3' },
    ])
    api.listarCalculosAgronomicos.mockResolvedValue({
      itens: [],
      pagina: 0,
      totalPaginas: 0,
      totalItens: 0,
    })
    api.calcularCalagem.mockResolvedValue(CALAGEM)
  })

  /* Abre na tecla da região; sem PRNT não chama o backend e o visor diz o que falta. */
  it('sem PRNT não calcula e o resultado pede o PRNT', async () => {
    const usuario = userEvent.setup()
    renderizar()

    expect(screen.getByRole('radio', { name: /Saturação V%/ })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await digitarAmostra(usuario)
    await usuario.type(screen.getByRole('textbox', { name: /^Saturação desejada/ }), '60')

    expect((await screen.findAllByText('Falta 1 de 8 dados')).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'PRNT do calcário' })).toHaveAttribute(
      'href',
      '#calcario-prnt',
    )
    expect(api.calcularCalagem).not.toHaveBeenCalled()
  })

  it('com tudo informado, calcula ao vivo e mostra a dose na escala do backend', async () => {
    const usuario = userEvent.setup()
    renderizar()

    await digitarAmostra(usuario)
    await usuario.type(screen.getByRole('textbox', { name: /^Saturação desejada/ }), '60')
    await usuario.type(
      screen.getByRole('textbox', { name: /^PRNT do calcário/ }),
      '66,6667',
    )

    await waitFor(() =>
      expect(api.calcularCalagem).toHaveBeenLastCalledWith({
        sample: {
          calcium: 2.5,
          magnesium: 1.2,
          potassium: 0.3,
          sodium: null,
          aluminum: null,
          potentialAcidity: 6,
          unit: 'CMOLC_DM3',
        },
        targetBaseSaturation: 60,
        limestonePrnt: 66.6667,
        areaHectares: 12.5,
        application: { incorporationDepthCm: 20, coveredSurfacePercent: 100 },
        stateUf: 'GO',
      }),
    )
    const visor = screen.getByRole('region', { name: METODO.name })
    await waitFor(() =>
      expect(visor.querySelector('[aria-live="polite"]')).toHaveTextContent(
        'Dose a aplicar: 3,00 t/ha',
      ),
    )
    await usuario.click(screen.getByRole('button', { name: /Ver a conta/ }))
    expect(
      screen.getByRole('list', { name: 'A conta de cada passo' }),
    ).toHaveTextContent('10 × (60 − 40) / 66,6667')
  })

  /* Grava exatamente o cenário do visor, pelo endpoint do histórico do talhão. */
  it('salvar no histórico grava a entrada do cálculo na tela', async () => {
    const usuario = userEvent.setup()
    api.salvarCalagem.mockResolvedValue({} as never)
    renderizar()

    await digitarAmostra(usuario)
    await usuario.type(screen.getByRole('textbox', { name: /^Saturação desejada/ }), '60')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '85')
    // O botão muda de lugar quando o resultado chega (vai para baixo do Resultado):
    // busca de novo a cada tentativa em vez de guardar o elemento antigo.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Salvar no histórico' })).toBeEnabled(),
    )
    await usuario.click(screen.getByRole('button', { name: 'Salvar no histórico' }))

    await waitFor(() =>
      expect(api.salvarCalagem).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ limestonePrnt: 85, targetBaseSaturation: 60 }),
        // Teores digitados: sem camada de laudo (CALC-11).
        null,
      ),
    )
    expect(
      await screen.findByRole('button', { name: 'Salvo no histórico' }),
    ).toBeDisabled()
  })

  /* O laudo digitado em um método vale nos outros: trocar de tecla não apaga nada. */
  it('a amostra digitada na calagem continua no balanço de cátions', async () => {
    const usuario = userEvent.setup()
    renderizar()

    await digitarAmostra(usuario)
    await usuario.click(screen.getByRole('radio', { name: /Balanço/ }))

    expect(screen.getByRole('textbox', { name: /^Cálcio/ })).toHaveValue('2,5')
    await waitFor(() =>
      expect(api.calcularBalancoCations).toHaveBeenCalledWith(
        expect.objectContaining({ calcium: 2.5, potentialAcidity: 6 }),
      ),
    )
  })

  it('K fora do plausível avisa sem impedir o cálculo', async () => {
    const usuario = userEvent.setup()
    renderizar()

    await usuario.type(screen.getByRole('textbox', { name: /^Potássio/ }), '117')

    expect(
      await screen.findByText(/Acima do plausível para solos \(até 3 cmolc\/dm³\)/),
    ).toBeInTheDocument()
  })

  /*
   * Laudo sem Al (padrão IAC): o campo fica em branco, nunca zero — com zero o
   * backend calcularia m% = 0% para uma análise que não separa o alumínio.
   */
  it('preencher pelo laudo deixa em branco o que o laudo não traz', async () => {
    const usuario = userEvent.setup()
    const camada: CamadaAnalise = {
      id: 1,
      rowIndex: 0,
      calcium: 2.5,
      magnesium: 1.2,
      potassium: 0.3,
      potentialAcidity: 6,
      smpIndex: 5.7,
    }
    api.listarAnalisesSolo.mockResolvedValue([
      {
        id: 3,
        fieldId: 7,
        fileName: 'laudo.pdf',
        objectKey: 'k',
        extractionStatus: 'EXTRACTED',
        createdAt: '2026-09-01T10:00:00',
      },
    ])
    api.listarCamadasAnalise.mockResolvedValue([camada])
    renderizar()

    await usuario.selectOptions(
      await screen.findByLabelText('Preencher a partir de um laudo'),
      '3',
    )

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: /^Cálcio/ })).toHaveValue('2,5'),
    )
    expect(screen.getByRole('textbox', { name: /^Alumínio/ })).toHaveValue('')
    await escolherSmp(usuario)
    expect(screen.getByRole('textbox', { name: 'Índice SMP' })).toHaveValue('5,7')
  })

  /* CALC-11: o cálculo gravado registra de qual camada do laudo vieram os teores. */
  it('salvar depois de preencher pelo laudo manda a camada junto', async () => {
    const usuario = userEvent.setup()
    api.listarAnalisesSolo.mockResolvedValue([
      {
        id: 3,
        fieldId: 7,
        fileName: 'laudo.pdf',
        objectKey: 'k',
        extractionStatus: 'EXTRACTED',
        createdAt: '2026-09-01T10:00:00',
      },
    ])
    api.listarCamadasAnalise.mockResolvedValue([
      {
        id: 31,
        rowIndex: 0,
        calcium: 2.5,
        magnesium: 1.2,
        potassium: 0.3,
        potentialAcidity: 6,
      },
    ])
    api.salvarCalagem.mockResolvedValue({} as never)
    renderizar()

    await usuario.selectOptions(
      await screen.findByLabelText('Preencher a partir de um laudo'),
      '3',
    )
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: /^Cálcio/ })).toHaveValue('2,5'),
    )
    await usuario.type(screen.getByRole('textbox', { name: /^Saturação desejada/ }), '60')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '85')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Salvar no histórico' })).toBeEnabled(),
    )
    await usuario.click(screen.getByRole('button', { name: 'Salvar no histórico' }))

    await waitFor(() =>
      expect(api.salvarCalagem).toHaveBeenCalledWith(7, expect.anything(), 31),
    )
  })

  /* CALC-12: no RS e em SC o SMP é o método oficial; ele grava no histórico como os outros. */
  it('calagem SMP grava no histórico pelo endpoint dele', async () => {
    const usuario = userEvent.setup()
    api.calcularCalagemSmp.mockResolvedValue({
      smpIndex: '6.5',
      targetPh: 'PH_6_0',
      tabulatedDoseTons: '1.1',
      limestonePrnt: '100',
      correctionFactor: '1',
      dosePerHectareTons: '1.1',
      steps: [],
      method: { ...METODO, code: 'LIMING_SMP_INDEX', name: 'Calagem pelo índice SMP' },
    })
    api.salvarCalagemSmp.mockResolvedValue({} as never)
    renderizar()

    await escolherSmp(usuario)
    await usuario.type(screen.getByRole('textbox', { name: 'Índice SMP' }), '6,5')
    await usuario.selectOptions(screen.getByLabelText('pH em água desejado'), 'PH_6_0')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '100')
    const salvar = await screen.findByRole('button', { name: 'Salvar no histórico' })
    await waitFor(() => expect(salvar).toBeEnabled())
    await usuario.click(salvar)

    await waitFor(() =>
      expect(api.salvarCalagemSmp).toHaveBeenCalledWith(
        7,
        {
          smpIndex: 6.5,
          targetPh: 'PH_6_0',
          limestonePrnt: 100,
          areaHectares: 12.5,
          application: { incorporationDepthCm: 20, coveredSurfacePercent: 100 },
          stateUf: 'GO',
          organicMatterPercent: null,
          aluminum: null,
          aluminumUnit: 'CMOLC_DM3',
        },
        null,
      ),
    )
    expect(
      screen.queryByText(/ainda não guarda a calagem pelo índice SMP/),
    ).not.toBeInTheDocument()
  })

  /* CALC-08: a tecla SMP pede MO e Al para a dose de solo pouco tamponado; o Al é o da amostra. */
  it('calagem SMP leva a MO e o Al da amostra para o cálculo', async () => {
    const usuario = userEvent.setup()
    api.calcularCalagemSmp.mockResolvedValue({
      smpIndex: '6.5',
      targetPh: 'PH_6_0',
      tabulatedDoseTons: '1.1',
      limestonePrnt: '100',
      correctionFactor: '1',
      dosePerHectareTons: '1.10',
      steps: [],
      method: { ...METODO, code: 'LIMING_SMP_INDEX', name: 'Calagem pelo índice SMP' },
    })
    renderizar()
    await usuario.type(screen.getByRole('textbox', { name: /^Alumínio/ }), '0,4')

    await escolherSmp(usuario)
    expect(screen.getByRole('textbox', { name: /^Alumínio/ })).toHaveValue('0,4')
    await usuario.type(screen.getByRole('textbox', { name: 'Índice SMP' }), '6,5')
    await usuario.type(screen.getByRole('textbox', { name: /^Matéria orgânica/ }), '1,5')
    await usuario.selectOptions(screen.getByLabelText('pH em água desejado'), 'PH_6_0')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '100')

    await waitFor(() =>
      expect(api.calcularCalagemSmp).toHaveBeenLastCalledWith(
        expect.objectContaining({
          smpIndex: 6.5,
          organicMatterPercent: 1.5,
          aluminum: 0.4,
          aluminumUnit: 'CMOLC_DM3',
        }),
      ),
    )
  })

  /* CALC-10: com preço, o pedido leva price e o visor mostra o custo em reais. */
  it('preço do calcário vai no pedido e o custo aparece no visor', async () => {
    const usuario = userEvent.setup()
    api.calcularCalagem.mockResolvedValue({
      ...CALAGEM,
      cost: {
        pricePerTon: '180',
        freightPerTon: '20',
        deliveredPricePerTon: '200.00',
        effectiveTonCost: '235.29',
        costPerHectare: '600.00',
        totalCost: '7500.00',
      },
    })
    renderizar()
    await digitarAmostra(usuario)
    await usuario.type(screen.getByRole('textbox', { name: /^Saturação desejada/ }), '60')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '85')
    await usuario.type(screen.getByRole('textbox', { name: /^Preço do calcário/ }), '180')
    await usuario.type(
      screen.getByRole('textbox', { name: /^Frete até a propriedade/ }),
      '20',
    )

    await waitFor(() =>
      expect(api.calcularCalagem).toHaveBeenLastCalledWith(
        expect.objectContaining({ price: { pricePerTon: 180, freightPerTon: 20 } }),
      ),
    )
    expect(await screen.findByText('Custo por hectare')).toBeInTheDocument()
    expect(screen.getByText('600,00')).toBeInTheDocument()
  })
  /* CALC-09: a cultura do talhão preenche o pH com a fonte; trocar mostra o que ela pedia. */
  it('cultura do talhão preenche o pH do SMP com a fonte', async () => {
    const usuario = userEvent.setup()
    renderComProviders(
      <CalculadoraTalhao
        talhaoId={7}
        areaTalhao={12.5}
        uf="RS"
        metodosDaRegiao={['calagem-smp']}
        padroesDaCultura={{
          crop: 'SOYBEAN',
          cropLabel: 'Soja',
          liming: { targetPh: 'PH_6_0', source: 'Manual RS/SC, 2016, Tabela 5.1' },
        }}
      />,
    )

    const ph = screen.getByLabelText('pH em água desejado')
    expect(ph).toHaveValue('PH_6_0')
    expect(ph).toHaveAccessibleDescription(
      /Pela cultura do talhão \(Soja\): Manual RS\/SC, 2016, Tabela 5\.1\./,
    )
    expect(screen.getByRole('textbox', { name: /^PRNT do calcário/ })).toHaveValue('')

    await usuario.selectOptions(ph, 'PH_6_5')
    expect(ph).toHaveAccessibleDescription(
      /Você alterou: a cultura do talhão \(Soja\) pede pH 6,0/,
    )
  })

  it('sem cultura, o pH fica por escolher e o visor pede', async () => {
    const usuario = userEvent.setup()
    renderizar()
    await escolherSmp(usuario)
    await usuario.type(screen.getByRole('textbox', { name: 'Índice SMP' }), '6,5')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '100')

    expect(screen.getByLabelText('pH em água desejado')).toHaveValue('')
    expect(await screen.findByRole('link', { name: 'pH desejado' })).toBeInTheDocument()
    expect(screen.getAllByText('Falta 1 de 5 dados').length).toBeGreaterThan(0)
    expect(api.calcularCalagemSmp).not.toHaveBeenCalled()
  })

  /* Potássio em mg/dm³: o número vai como digitado e o pedido leva a unidade; quem converte é o backend. */
  it('K em mg/dm³ sai com a unidade do potássio, sem converter no front', async () => {
    const usuario = userEvent.setup()
    api.calcularIndicesFertilidade.mockResolvedValue({} as never)
    renderizar()
    await usuario.click(screen.getByRole('radio', { name: /^Índices/ }))
    await usuario.type(screen.getByRole('textbox', { name: /^Cálcio/ }), '2,5')
    await usuario.type(screen.getByRole('textbox', { name: /^Magnésio/ }), '1,2')
    await usuario.type(screen.getByRole('textbox', { name: /^Acidez potencial/ }), '6')
    await usuario.selectOptions(screen.getByLabelText('Unidade do potássio'), 'MG_DM3')
    await usuario.type(screen.getByRole('textbox', { name: /^Potássio/ }), '117')

    await waitFor(() =>
      expect(api.calcularIndicesFertilidade).toHaveBeenLastCalledWith({
        calcium: 2.5,
        magnesium: 1.2,
        potassium: 117,
        sodium: null,
        aluminum: null,
        potentialAcidity: 6,
        unit: 'CMOLC_DM3',
        potassiumUnit: 'MG_DM3',
      }),
    )
    // A faixa plausível em cmolc/dm³ não vale para o número em mg/dm³.
    expect(screen.queryByText(/Acima do plausível/)).not.toBeInTheDocument()
  })

  it('K na unidade dos teores não manda potassiumUnit', async () => {
    const usuario = userEvent.setup()
    api.calcularIndicesFertilidade.mockResolvedValue({} as never)
    renderizar()
    await usuario.click(screen.getByRole('radio', { name: /^Índices/ }))
    await digitarAmostra(usuario)

    await waitFor(() => expect(api.calcularIndicesFertilidade).toHaveBeenCalled())
    expect(api.calcularIndicesFertilidade.mock.lastCall?.[0]).not.toHaveProperty('potassiumUnit')
  })

  /* O backend recusa o K acima do limite com o `code`: o erro aparece no campo do K. */
  it('K recusado pelo backend aparece no campo do K, com aria-invalid', async () => {
    const usuario = userEvent.setup()
    api.calcularIndicesFertilidade.mockRejectedValue(
      new ApiError('O potássio deve ser no máximo 3 cmolc/dm³.', 400, {
        code: 'agro-calculation.out-of-range',
      }),
    )
    renderizar()
    await usuario.click(screen.getByRole('radio', { name: /^Índices/ }))
    await usuario.type(screen.getByRole('textbox', { name: /^Cálcio/ }), '2,5')
    await usuario.type(screen.getByRole('textbox', { name: /^Magnésio/ }), '1,2')
    await usuario.type(screen.getByRole('textbox', { name: /^Acidez potencial/ }), '6')
    await usuario.type(screen.getByRole('textbox', { name: /^Potássio/ }), '9999')

    const campo = screen.getByRole('textbox', { name: /^Potássio/ })
    await waitFor(() => expect(campo).toHaveAttribute('aria-invalid', 'true'))
    expect(campo).toHaveAccessibleDescription(/no máximo 3 cmolc\/dm³/)
  })

  /* B1: com a rede caída o resultado diz o que houve, sem texto cru, e "Tentar de novo" refaz o cálculo. */
  it('erro de rede no cálculo vira frase com "Tentar de novo"', async () => {
    const usuario = userEvent.setup()
    api.calcularCalagem
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue(CALAGEM)
    renderizar()
    await digitarAmostra(usuario)
    await usuario.type(screen.getByRole('textbox', { name: /^Saturação desejada/ }), '60')
    await usuario.type(screen.getByRole('textbox', { name: /^PRNT do calcário/ }), '85')

    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent('Não deu para calcular agora. Seus valores estão guardados.')
    expect(aviso).not.toHaveTextContent(/Failed to fetch/)

    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    const visor = screen.getByRole('region', { name: METODO.name })
    await waitFor(() =>
      expect(visor.querySelector('[aria-live="polite"]')).toHaveTextContent(
        'Dose a aplicar: 3,00 t/ha',
      ),
    )
  })
})
