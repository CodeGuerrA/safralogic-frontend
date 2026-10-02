import { describe, expect, it } from 'vitest'
import type { PadroesDaCultura } from '@/api/tipos'
import {
  entradasIniciais,
  montarAmostra,
  montarCalagem,
  montarCalagemSmp,
  montarGessagem,
  montarGessagemBoletim100,
  ROTULO_PENDENCIA,
  type EntradasCalculadora,
} from './entradas'

const LAUDO: EntradasCalculadora = {
  ...entradasIniciais(12.5),
  calcium: '2,5',
  magnesium: '1,2',
  potassium: '0,30',
  potentialAcidity: '6,0',
}

describe('entradasIniciais', () => {
  /* A área vem do cadastro do talhão, já em pt-BR, e pode ser editada. */
  it('preenche a área do talhão com vírgula e a aplicação de referência', () => {
    const entradas = entradasIniciais(12.5)
    expect(entradas.areaHectares).toBe('12,5')
    expect(entradas.incorporationDepthCm).toBe('20')
    expect(entradas.coveredSurfacePercent).toBe('100')
  })

  /* PRNT, V2, teores, SMP e argila nunca nascem preenchidos: são do laudo e do calcário. */
  it('não inventa PRNT, V2 nem teores', () => {
    const entradas = entradasIniciais(null)
    expect(entradas.areaHectares).toBe('')
    expect(entradas.limestonePrnt).toBe('')
    expect(entradas.targetBaseSaturation).toBe('')
    expect(entradas.calcium).toBe('')
    expect(entradas.smpIndex).toBe('')
    expect(entradas.clayContent).toBe('')
  })
})

describe('montarAmostra', () => {
  it('sem teores, lista o que falta e não monta entrada', () => {
    const montagem = montarAmostra(entradasIniciais(null))

    expect(montagem.entrada).toBeNull()
    expect(montagem.pendencias).toEqual([
      'calcium',
      'magnesium',
      'potassium',
      'potentialAcidity',
    ])
    expect(montagem.erros).toEqual({})
  })

  it('lê a vírgula do laudo e manda os números ao backend', () => {
    expect(montarAmostra(LAUDO).entrada).toEqual({
      calcium: 2.5,
      magnesium: 1.2,
      potassium: 0.3,
      sodium: null,
      aluminum: null,
      potentialAcidity: 6,
      unit: 'CMOLC_DM3',
    })
  })

  /*
   * Al em branco é "não informado", nunca zero: com zero o backend calcularia
   * m% = 0% para um laudo que simplesmente não separa o alumínio (padrão IAC).
   */
  it('alumínio em branco vai como null, não como zero', () => {
    const entrada = montarAmostra({ ...LAUDO, aluminum: '' }).entrada
    expect(entrada?.aluminum).toBeNull()

    const comZero = montarAmostra({ ...LAUDO, aluminum: '0' }).entrada
    expect(comZero?.aluminum).toBe(0)
  })

  it('número mal digitado vira erro no campo e bloqueia o cálculo', () => {
    const montagem = montarAmostra({ ...LAUDO, calcium: '2,5,1' })

    expect(montagem.entrada).toBeNull()
    expect(montagem.erros.calcium).toBe('Use só números, com vírgula nos decimais')
  })

  it('teor negativo usa a mensagem da validação', () => {
    const montagem = montarAmostra({ ...LAUDO, potassium: '-0,1' })

    expect(montagem.entrada).toBeNull()
    expect(montagem.erros.potassium).toBe('O potássio não pode ser negativo')
  })
})

describe('montarCalagem', () => {
  const CALAGEM = { ...LAUDO, targetBaseSaturation: '60', limestonePrnt: '85' }

  it('PRNT em branco é pendência: nunca há PRNT padrão', () => {
    const montagem = montarCalagem({ ...CALAGEM, limestonePrnt: '' }, 'GO')

    expect(montagem.entrada).toBeNull()
    expect(montagem.pendencias).toEqual(['limestonePrnt'])
  })

  /* CALC-10: preço e frete opcionais, nunca pré-preenchidos; vão no pedido como price. */
  it('leva o preço e o frete do calcário quando informados', () => {
    expect(
      montarCalagem({ ...CALAGEM, limestonePrice: '180', limestoneFreight: '20' }, 'GO')
        .entrada?.price,
    ).toEqual({ pricePerTon: 180, freightPerTon: 20 })
    expect(montarCalagem(CALAGEM, 'GO').entrada?.price).toBeUndefined()
    expect(entradasIniciais(10).limestonePrice).toBe('')
  })

  it('frete sem preço é erro no preço', () => {
    const montagem = montarCalagem({ ...CALAGEM, limestoneFreight: '20' }, 'GO')
    expect(montagem.entrada).toBeNull()
    expect(montagem.erros.limestonePrice).toBe('Informe o preço junto com o frete')
  })

  it('PRNT zero é erro com a mensagem do backend', () => {
    const montagem = montarCalagem({ ...CALAGEM, limestonePrnt: '0' }, 'GO')
    expect(montagem.erros.limestonePrnt).toBe('O PRNT deve ser maior que zero')
  })

  it('profundidade fora de 5 a 40 cm é erro; apagada é pendência', () => {
    expect(
      montarCalagem({ ...CALAGEM, incorporationDepthCm: '45' }, 'GO').erros
        .incorporationDepthCm,
    ).toBe('A profundidade de incorporação deve estar entre 5 e 40 cm')
    expect(
      montarCalagem({ ...CALAGEM, incorporationDepthCm: '' }, 'GO').pendencias,
    ).toEqual(['incorporationDepthCm'])
  })

  it('monta a entrada com a aplicação, a área do talhão e a UF', () => {
    expect(
      montarCalagem({ ...CALAGEM, incorporationDepthCm: '30' }, 'GO').entrada,
    ).toEqual({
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
      limestonePrnt: 85,
      areaHectares: 12.5,
      application: { incorporationDepthCm: 30, coveredSurfacePercent: 100 },
      stateUf: 'GO',
    })
  })

  it('área em branco vai como null e não bloqueia', () => {
    const entrada = montarCalagem({ ...CALAGEM, areaHectares: '' }, null).entrada
    expect(entrada?.areaHectares).toBeNull()
    expect(entrada?.stateUf).toBeUndefined()
  })
})

describe('montarCalagemSmp', () => {
  const SMP = {
    ...entradasIniciais(10),
    smpIndex: '5,7',
    limestonePrnt: '80',
    targetPh: 'PH_6_0' as const,
  }

  it('índice SMP fora da faixa possível é erro', () => {
    expect(montarCalagemSmp({ ...SMP, smpIndex: '2,5' }, 'RS').erros.smpIndex).toBe(
      'Índice SMP fora da faixa possível (3,0 a 8,0)',
    )
  })

  it('só pede SMP, PRNT e aplicação — não os teores', () => {
    const montagem = montarCalagemSmp({ ...SMP, smpIndex: '', limestonePrnt: '' }, 'RS')
    expect(montagem.pendencias).toEqual(['smpIndex', 'limestonePrnt'])
  })

  it('monta o pedido com o pH desejado e a aplicação', () => {
    expect(montarCalagemSmp({ ...SMP, targetPh: 'PH_6_5' }, 'RS').entrada).toEqual({
      smpIndex: 5.7,
      targetPh: 'PH_6_5',
      limestonePrnt: 80,
      areaHectares: 10,
      application: { incorporationDepthCm: 20, coveredSurfacePercent: 100 },
      stateUf: 'RS',
      organicMatterPercent: null,
      aluminum: null,
      aluminumUnit: 'CMOLC_DM3',
    })
  })

  /* CALC-08: MO e Al são opcionais; vão para a dose de solo pouco tamponado. */
  it('leva a MO e o Al, na unidade dos teores, quando informados', () => {
    const entrada = montarCalagemSmp(
      { ...SMP, organicMatter: '1,5', aluminum: '4', unit: 'MMOLC_DM3' },
      'RS',
    ).entrada
    expect(entrada).toMatchObject({
      organicMatterPercent: 1.5,
      aluminum: 4,
      aluminumUnit: 'MMOLC_DM3',
    })
  })

  it('MO acima de 100% é erro', () => {
    expect(
      montarCalagemSmp({ ...SMP, organicMatter: '120' }, 'RS').erros.organicMatter,
    ).toBe('A matéria orgânica vai de 0 a 100%')
  })
})

describe('montarGessagem', () => {
  it('argila em branco é pendência', () => {
    expect(
      montarGessagem({ ...entradasIniciais(null), cropCycleType: 'ANNUAL' }, 'GO').pendencias,
    ).toEqual(['clayContent'])
  })

  it('subsuperfície em branco vai como null: a indicação fica indefinida, não "não precisa"', () => {
    expect(
      montarGessagem(
        { ...entradasIniciais(8), clayContent: '35', cropCycleType: 'ANNUAL' },
        'GO',
      ).entrada,
    ).toEqual({
      clayContent: 35,
      clayUnit: 'PERCENT',
      cropCycleType: 'ANNUAL',
      subsurfaceAluminumSaturation: null,
      subsurfaceCalcium: null,
      calciumUnit: 'CMOLC_DM3',
      areaHectares: 8,
      stateUf: 'GO',
    })
  })
})

describe('montarGessagemBoletim100', () => {
  /* O Boletim 100 não tem ciclo anual/perene; a cultura em branco vale o critério geral. */
  it('vai sem o ciclo e com a cultura, que em branco segue como null', () => {
    expect(
      montarGessagemBoletim100(
        { ...entradasIniciais(8), clayContent: '600', clayUnit: 'G_KG' },
        'SP',
      ).entrada,
    ).toEqual({
      clayContent: 600,
      clayUnit: 'G_KG',
      crop: null,
      subsurfaceAluminumSaturation: null,
      subsurfaceCalcium: null,
      calciumUnit: 'CMOLC_DM3',
      areaHectares: 8,
      stateUf: 'SP',
    })
  })

  it('argila em branco é pendência', () => {
    expect(montarGessagemBoletim100(entradasIniciais(null), 'SP').pendencias).toEqual([
      'clayContent',
    ])
  })
})

describe('entradasIniciais do gesso', () => {
  /* O manual do gesso abre no da região (SP: Boletim 100); sem região, a CT 32 de sempre. */
  it('abre no manual de gesso da região', () => {
    expect(entradasIniciais(null, 'GYPSUM_BOLETIM_100').gypsumMethod).toBe(
      'GYPSUM_BOLETIM_100',
    )
    expect(entradasIniciais(null).gypsumMethod).toBe('GYPSUM_CLAY_CONTENT')
    expect(entradasIniciais(null, null).gypsumCrop).toBe('')
  })
})

describe('preço do gesso', () => {
  it('vai nos dois manuais de gesso', () => {
    const entradas = {
      ...entradasIniciais(8),
      clayContent: '35',
      gypsumPrice: '150',
      cropCycleType: 'ANNUAL' as const,
    }
    expect(montarGessagem(entradas, 'GO').entrada?.price).toEqual({
      pricePerTon: 150,
      freightPerTon: null,
    })
    expect(montarGessagemBoletim100(entradas, 'SP').entrada?.price).toEqual({
      pricePerTon: 150,
      freightPerTon: null,
    })
  })

  it('preço zero é erro', () => {
    expect(
      montarGessagem({ ...entradasIniciais(8), clayContent: '35', gypsumPrice: '0' }, 'GO')
        .erros.gypsumPrice,
    ).toBe('O preço deve ser maior que zero')
  })
})

/* CALC-09: o alvo vem da cultura do talhão, pelo manual da região, ou não vem. */
describe('entradasIniciais pela cultura do talhão', () => {
  const SOJA_RS: PadroesDaCultura = {
    crop: 'SOYBEAN',
    cropLabel: 'Soja',
    liming: { targetPh: 'PH_6_0', source: 'Manual RS/SC, 2016, Tabela 5.1' },
    gypsum: {
      cropCycleType: 'ANNUAL',
      cycleSource: 'Circular Técnica 32, Embrapa Cerrados, 2005',
      boletim100Crop: 'GENERAL',
      boletim100Source: 'Boletim 100, IAC, 2. ed., 1996, item 6.4',
    },
  }

  it('preenche o pH, o ciclo e a cultura do Boletim 100 pela cultura', () => {
    const entradas = entradasIniciais(10, null, SOJA_RS)
    expect(entradas.targetPh).toBe('PH_6_0')
    expect(entradas.cropCycleType).toBe('ANNUAL')
    expect(entradas.gypsumCrop).toBe('GENERAL')
    expect(entradas.limestonePrnt).toBe('')
  })

  /* MG: a linha do Quadro 8.1 dá o Ve (V2), o mt e o X. */
  it('em MG preenche o V2, a cultura do quadro, o mt e o X', () => {
    const entradas = entradasIniciais(10, null, {
      crop: 'COFFEE',
      cropLabel: 'Café',
      liming: {
        targetBaseSaturation: 60,
        limingCrop: {
          code: 'COFFEE',
          label: 'Café',
          group: 'Plantas industriais',
          maxAluminumSaturation: 25,
          requiredCalciumMagnesium: '3.5',
          targetBaseSaturation: 60,
        },
        source: '5ª Aproximação, CFSEMG, 1999, Quadro 8.1',
      },
    })
    expect(entradas.targetBaseSaturation).toBe('60')
    expect(entradas.limingCrop).toBe('COFFEE')
    expect(entradas.maxAluminumSaturation).toBe('25')
    expect(entradas.requiredCalciumMagnesium).toBe('3,5')
  })

  /* Sem cultura reconhecida, nada de pH 6,0 ou ciclo anual "de fábrica": pendência. */
  it('sem cultura, o pH e o ciclo ficam por escolher e viram pendência', () => {
    const entradas = { ...entradasIniciais(10), smpIndex: '5,7', limestonePrnt: '80' }
    expect(entradas.targetPh).toBe('')
    expect(entradas.cropCycleType).toBe('')
    expect(montarCalagemSmp(entradas, 'RS').pendencias).toEqual(['targetPh'])
    expect(montarGessagem({ ...entradas, clayContent: '35' }, 'GO').pendencias).toEqual([
      'cropCycleType',
    ])
    expect(ROTULO_PENDENCIA.targetPh).toBe('pH desejado')
  })
})
