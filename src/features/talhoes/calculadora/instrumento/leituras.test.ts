import { describe, expect, it } from 'vitest'
import type {
  BalancoCations,
  CalagemSmp,
  IndicadorBalancoCations,
  IndicesFertilidade,
  RecomendacaoCalagem,
  RecomendacaoGessagem,
  ReferenciaMetodo,
} from '@/api/tipos'
import {
  leituraBalanco,
  leituraCalagem,
  leituraCalagemSmp,
  leituraGessagem,
  leituraIndices,
} from './leituras'

const METODO: ReferenciaMetodo = {
  code: 'LIMING_BASE_SATURATION',
  name: 'Calagem pela saturação por bases',
  formula: 'NC = (T × (V2 − V1) / 100) × f',
  source: 'Embrapa (2004)',
  assumptions: [],
}

const CALAGEM: RecomendacaoCalagem = {
  currentBaseSaturation: '40.0',
  targetBaseSaturation: '60.0',
  totalCec: '10.00',
  correctionFactor: '1.18',
  referenceDosePerHectareTons: '2.35',
  dosePerHectareTons: '3.53',
  totalTons: '44.13',
  steps: [],
  method: METODO,
}

describe('leituraCalagem', () => {
  /* O número vai como o backend mandou: a escala ("3.00") é da recomendação. */
  it('dose a aplicar é o número principal, na escala do backend', () => {
    const leitura = leituraCalagem({ ...CALAGEM, dosePerHectareTons: '3.00' })

    expect(leitura.principal).toMatchObject({
      rotulo: 'Dose a aplicar',
      valor: '3.00',
      unidade: 't/ha',
    })
    expect(leitura.principal.nota).toBeUndefined()
  })

  it('dose zero explica que não há calagem a fazer', () => {
    const leitura = leituraCalagem({ ...CALAGEM, dosePerHectareTons: '0.00' })
    expect(leitura.principal.nota).toBe(
      'A saturação atual já alcança a desejada: não há calagem a fazer.',
    )
  })

  /* CALC-10: o custo aparece em reais ao lado da dose, com a tonelada efetiva no calcário. */
  it('mostra o custo por hectare, do talhão e da tonelada efetiva quando há preço', () => {
    const leitura = leituraCalagem({
      ...CALAGEM,
      cost: {
        pricePerTon: '180',
        freightPerTon: '20',
        deliveredPricePerTon: '200.00',
        effectiveTonCost: '250.00',
        costPerHectare: '706.00',
        totalCost: '8826.00',
      },
    })
    const rotulos = leitura.secundarias.map((l) => [l.rotulo, l.valor, l.unidade])
    expect(rotulos).toContainEqual(['Custo por hectare', '706.00', 'R$/ha'])
    expect(rotulos).toContainEqual(['Custo do talhão', '8826.00', 'R$'])
    expect(rotulos).toContainEqual(['Custo da tonelada efetiva', '250.00', 'R$/t'])
    expect(
      leituraCalagem(CALAGEM).secundarias.some((l) => l.rotulo === 'Custo por hectare'),
    ).toBe(false)
  })

  it('sem área, o total diz o que falta', () => {
    const leitura = leituraCalagem({ ...CALAGEM, totalTons: undefined })
    expect(leitura.secundarias.find((l) => l.rotulo === 'Total do talhão')).toMatchObject(
      {
        valor: undefined,
        nota: 'informe a área',
      },
    )
  })

  it('aviso de região vem para o visor; sem aviso, lista vazia', () => {
    expect(
      leituraCalagem({ ...CALAGEM, regionWarning: 'Método do Cerrado.' }).avisos,
    ).toEqual(['Método do Cerrado.'])
    expect(leituraCalagem(CALAGEM).avisos).toEqual([])
  })
})

describe('leituraCalagemSmp', () => {
  const SMP: CalagemSmp = {
    smpIndex: '5.7',
    targetPh: '6,0',
    tabulatedDoseTons: '4.0',
    limestonePrnt: '80',
    correctionFactor: '1.25',
    referenceDosePerHectareTons: '5.00',
    dosePerHectareTons: '5.00',
    totalTons: null,
    regionWarning: null,
    lowBufferWarning: 'Solo pouco tamponado.',
    noTillWarning: 'Plantio direto: Tabela 5.3.',
    steps: [],
    method: { ...METODO, code: 'LIMING_SMP_INDEX' },
  }

  it('junta os três avisos do SMP, sem os vazios', () => {
    expect(leituraCalagemSmp(SMP).avisos).toEqual([
      'Solo pouco tamponado.',
      'Plantio direto: Tabela 5.3.',
    ])
  })

  /* CALC-08: com MO e Al em solo pouco tamponado, a dose da equação aparece ao lado da tabela. */
  it('mostra a dose pela MO e pelo Al quando o backend a calcula', () => {
    const comEquacao: CalagemSmp = {
      ...SMP,
      lowBuffer: {
        organicMatterPercent: '1.5',
        aluminumCmolc: '0.4',
        requirementTons: '1.67',
        referenceDosePerHectareTons: '1.67',
        dosePerHectareTons: '1.67',
        totalTons: null,
      },
    }
    expect(
      leituraCalagemSmp(comEquacao).secundarias.find(
        (l) => l.rotulo === 'Dose pela MO e pelo Al',
      ),
    ).toMatchObject({ valor: '1.67', unidade: 't/ha' })
    expect(
      leituraCalagemSmp(SMP).secundarias.some(
        (l) => l.rotulo === 'Dose pela MO e pelo Al',
      ),
    ).toBe(false)
  })

  it('mostra a dose da tabela para conferir no manual impresso', () => {
    expect(
      leituraCalagemSmp(SMP).secundarias.find(
        (l) => l.rotulo === 'Dose da tabela (PRNT 100%)',
      ),
    ).toMatchObject({ valor: '4.0', unidade: 't/ha' })
  })
})

describe('leituraIndices', () => {
  const INDICES: IndicesFertilidade = {
    sumOfBases: '4.00',
    totalCec: '10.00',
    baseSaturation: '40.0',
    steps: [],
    method: { ...METODO, code: 'SOIL_FERTILITY_INDICES' },
  }

  it('V% é o número principal', () => {
    expect(leituraIndices(INDICES).principal).toMatchObject({
      rotulo: 'Saturação por bases (V)',
      valor: '40.0',
      unidade: '%',
    })
  })

  /* Laudo sem Al (padrão IAC): m% não existe, e o visor diz por quê em vez de mostrar 0. */
  it('sem alumínio, m% e CTC efetiva dizem que exigem o Al', () => {
    const leitura = leituraIndices(INDICES)
    const m = leitura.secundarias.find((l) => l.rotulo === 'Saturação por alumínio (m)')
    expect(m).toMatchObject({
      valor: undefined,
      nota: 'exige o alumínio trocável no laudo',
    })
  })

  it('com alumínio, a nota é a interpretação do m%', () => {
    const leitura = leituraIndices({
      ...INDICES,
      aluminumSaturation: '9.1',
      aluminumSaturationDescription: 'Baixo (pouco prejudicial)',
    })
    const m = leitura.secundarias.find((l) => l.rotulo === 'Saturação por alumínio (m)')
    expect(m).toMatchObject({ valor: '9.1', nota: 'Baixo (pouco prejudicial)' })
  })
})

describe('leituraBalanco', () => {
  const indicador = (
    valor: string,
    classe: 'ADEQUATE' | 'ABOVE_RANGE',
    lo: string,
    hi: string,
  ) =>
    ({
      value: valor,
      interpretation: classe,
      adequateLowerBound: lo,
      adequateUpperBound: hi,
    }) satisfies IndicadorBalancoCations

  const BALANCO: BalancoCations = {
    calciumMagnesiumRatio: indicador('2.1', 'ADEQUATE', '1', '5'),
    calciumPotassiumRatio: indicador('8.3', 'ADEQUATE', '8', '16'),
    magnesiumPotassiumRatio: indicador('4.0', 'ADEQUATE', '2', '10'),
    calciumPlusMagnesiumPotassiumRatio: indicador('12.3', 'ADEQUATE', '10', '30'),
    calciumSaturation: indicador('25.0', 'ADEQUATE', '20', '60'),
    magnesiumSaturation: indicador('12.0', 'ADEQUATE', '5', '20'),
    potassiumSaturation: indicador('3.0', 'ADEQUATE', '2', '5'),
    potassiumSaturationCerrado: indicador('3.0', 'ADEQUATE', '2', '3'),
    steps: [],
    method: { ...METODO, code: 'CATION_BALANCE' },
  }

  it('Ca/Mg é o principal, com a classe e a faixa em pt-BR', () => {
    expect(leituraBalanco(BALANCO).principal).toMatchObject({
      rotulo: 'Relação Ca/Mg',
      valor: '2.1',
      nota: 'adequado, faixa 1 a 5',
    })
  })

  /* Decisão do Carlos (28/09): mostrar as duas faixas do Boletim Técnico 2 para o K. */
  it('K na CTC traz as duas faixas: ideal e Tabela 5A do Cerrado', () => {
    const k = leituraBalanco({
      ...BALANCO,
      potassiumSaturation: indicador('4.2', 'ADEQUATE', '2', '5'),
      potassiumSaturationCerrado: indicador('4.2', 'ABOVE_RANGE', '2', '3'),
    }).secundarias.find((l) => l.rotulo === 'K na CTC')

    expect(k).toMatchObject({
      valor: '4.2',
      unidade: '%',
      nota: 'adequado, faixa 2 a 5%; Cerrado (Tabela 5A): acima da faixa de 2 a 3%',
    })
  })

  it('sem valor (divisor zero), a nota é o motivo do backend', () => {
    const leitura = leituraBalanco({
      ...BALANCO,
      calciumPotassiumRatio: {
        adequateLowerBound: '8',
        adequateUpperBound: '16',
        reason: 'Potássio igual a zero na amostra: relação Ca/K indefinida.',
      },
    })
    expect(leitura.secundarias.find((l) => l.rotulo === 'Relação Ca/K')).toMatchObject({
      valor: undefined,
      nota: 'Potássio igual a zero na amostra: relação Ca/K indefinida.',
    })
  })
})

describe('leituraGessagem', () => {
  const GESSO: RecomendacaoGessagem = {
    dosePerHectareKg: '1750.00',
    totalKg: '14000.00',
    recommendation: 'RECOMMENDED',
    recommendationReason: 'Saturação por alumínio de 25% na subsuperfície, acima de 20%.',
    steps: [],
    method: { ...METODO, code: 'GYPSUM_CLAY_CONTENT' },
  }

  it('indicada: a dose é a recomendação, com o motivo na nota', () => {
    expect(leituraGessagem(GESSO).principal).toMatchObject({
      rotulo: 'Dose de gesso',
      valor: '1750.00',
      unidade: 'kg/ha',
      nota: 'Gessagem indicada: Saturação por alumínio de 25% na subsuperfície, acima de 20%.',
    })
  })

  /* A dose sai sempre (o agrônomo quer o número), mas o rótulo não pode sugerir aplicar. */
  it('não indicada ou indefinida: o rótulo diz que é só se decidir aplicar', () => {
    const leitura = leituraGessagem({
      ...GESSO,
      recommendation: 'UNDETERMINED',
      recommendationReason: 'Sem os dados da camada de 20 a 40 cm.',
    })
    expect(leitura.principal.rotulo).toBe('Dose de gesso, caso decida aplicar')
    expect(leitura.principal.nota).toBe(
      'Indicação indefinida: Sem os dados da camada de 20 a 40 cm.',
    )
  })
})
