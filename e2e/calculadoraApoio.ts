import type { Page } from '@playwright/test'
import type { AnaliseSolo, CalculoAgronomico, CamadaAnalise } from '../src/api/tipos'
import { safra, simularTalhao } from './apiSimulada'

/*
 * Cenários de estado da calculadora (talhão 100) e do histórico, sobre a API simulada:
 *  - laudo:          um laudo lido, com duas profundidades, e dois cálculos no histórico;
 *  - sem-laudo:      nenhum laudo e histórico vazio (o vazio das duas telas);
 *  - laudos-erro:    a lista de laudos e a do histórico respondem 500;
 *  - calculo-erro:   há laudo, mas todo POST de /agro-calculations cai na rede (o erro do cálculo ao vivo).
 *  - pior-caso:      nomes enormes, 12 camadas, dose de 120,55 t/ha e 482.200,0 t na área, passo de 180
 *                    caracteres; o cálculo reage à entrada (CTC 0 recusa, K acima de 3 cmolc/dm³ recusa
 *                    com `code`, V2 = 50 devolve dose 0). Ver `e2e/calculadora-pior-caso.spec.ts`.
 *  - laudos-200:     200 laudos no talhão (o seletor tem de continuar usável).
 *  - (sem-laudo, acima, é o terceiro cenário do pior caso: a lista de laudos vazia.)
 * Ativar: `await simularCalculadora(page, 'laudo')` antes do `page.goto`.
 * Para ver o carregando, passe `atrasoMs` (a resposta demora e o esqueleto aparece).
 */
export type CenarioDaCalculadora = 'laudo' | 'sem-laudo' | 'laudos-erro' | 'calculo-erro'

/** Cenários do pior caso (break-ui); a suíte das 9 larguras roda os quatro de cima, esta, os de baixo. */
export type CenarioDePiorCaso = 'pior-caso' | 'laudos-200'

export const CENARIOS_DA_CALCULADORA: readonly CenarioDaCalculadora[] = [
  'laudo',
  'sem-laudo',
  'laudos-erro',
  'calculo-erro',
]

const ANALISE: AnaliseSolo = {
  id: 1,
  fieldId: 100,
  fileName: 'laudo-talhao-12-safra-2025.pdf',
  objectKey: 'teste/100/1-laudo-talhao-12-safra-2025.pdf',
  extractionStatus: 'EXTRACTED',
  labName: 'Laboratório Solo Vivo',
  createdAt: '2026-10-02T10:00:00',
}

const CAMADAS: CamadaAnalise[] = [
  {
    id: 11,
    rowIndex: 0,
    depthFromCm: 0,
    depthToCm: 20,
    calcium: 3.2,
    magnesium: 1.1,
    potassium: 0.28,
    sodium: 0.02,
    aluminum: 0.1,
    potentialAcidity: 4.6,
    clayPercent: 42,
    phWater: 5.4,
  },
  {
    id: 12,
    rowIndex: 1,
    depthFromCm: 20,
    depthToCm: 40,
    calcium: 1.8,
    magnesium: 0.7,
    potassium: 0.14,
    sodium: 0.02,
    aluminum: 0.4,
    potentialAcidity: 5.2,
    clayPercent: 48,
    phWater: 5.0,
  },
]

const METODO = {
  code: 'SOIL_FERTILITY_INDICES',
  name: 'Índices de fertilidade do solo',
  formula: 'SB = Ca + Mg + K (+ Na)',
  source: 'Manual de exemplo para a suíte',
  assumptions: ['Teores em cmolc/dm³'],
} as const

const CALCULOS: CalculoAgronomico[] = [
  {
    id: 1,
    fieldId: 100,
    method: 'SOIL_FERTILITY_INDICES',
    methodName: 'Índices de fertilidade do solo',
    formula: METODO.formula,
    source: METODO.source,
    input: {},
    result: { sumOfBases: '4.60', baseSaturation: '50.00' },
    createdBy: 'grubatto',
    createdAt: '2026-10-03T09:00:00',
  },
  {
    id: 2,
    fieldId: 100,
    method: 'LIMING_BASE_SATURATION',
    methodName: 'Calagem pela saturação por bases',
    formula: 'NC = (V2 − V1) × CTC / PRNT',
    source: METODO.source,
    input: {},
    result: { limeRequirement: '2.40' },
    reportOrigin: 'laudo-talhao-12-safra-2025.pdf · 0–20 cm',
    createdBy: 'grubatto',
    createdAt: '2026-10-04T09:00:00',
  },
]

const json = (corpo: unknown, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(corpo),
})

const pagina = <T>(itens: T[]) => ({
  content: itens,
  page: { size: 20, number: 0, totalElements: itens.length, totalPages: itens.length ? 1 : 0 },
})

export async function simularCalculadora(
  page: Page,
  cenario: CenarioDaCalculadora | CenarioDePiorCaso,
  { atrasoMs = 0 }: { atrasoMs?: number } = {},
) {
  await simularTalhao(page, [safra(3, 'Safra Soja 2026/27', 'ACTIVE')], { atrasoMs })

  // Rotas registradas depois valem primeiro; o que não é daqui segue para a simularTalhao (fallback).
  await page.route('**/api/v1/**', async (rota) => {
    const caminho = new URL(rota.request().url()).pathname.replace('/api/v1', '')
    const metodo = rota.request().method()

    if (cenario === 'pior-caso' || cenario === 'laudos-200') {
      const resposta = respostaDoPiorCaso(cenario, caminho, metodo, rota.request().postData())
      if (resposta) return rota.fulfill(resposta)
    }

    if (caminho === '/agro-calculations/regions/MT')
      return rota.fulfill(
        json({
          region: 'CERRADO',
          limingMethod: 'LIMING_BASE_SATURATION',
          acceptedLimingMethods: ['LIMING_BASE_SATURATION'],
          gypsumMethod: 'GYPSUM_CLAY_CONTENT',
        }),
      )
    if (caminho === '/agro-calculations/crop-defaults') return rota.fulfill(json({}))
    if (caminho === '/agro-calculations/methods') return rota.fulfill(json([METODO]))

    if (caminho === '/fields/100/soil-analyses') {
      if (cenario === 'laudos-erro')
        return rota.fulfill(json({ message: 'Erro interno' }, 500))
      return rota.fulfill(json(cenario === 'sem-laudo' ? [] : [ANALISE]))
    }
    if (caminho === '/soil-analyses/1/layers') return rota.fulfill(json(CAMADAS))

    if (caminho === '/fields/100/agro-calculations' && metodo === 'GET') {
      if (cenario === 'laudos-erro')
        return rota.fulfill(json({ message: 'Erro interno' }, 500))
      return rota.fulfill(json(pagina(cenario === 'sem-laudo' ? [] : CALCULOS)))
    }

    if (cenario === 'calculo-erro' && metodo === 'POST' && caminho.includes('/agro-calculations/'))
      return rota.abort('failed')

    if (metodo === 'POST' && caminho === '/agro-calculations/soil-fertility-indices')
      return rota.fulfill(
        json({
          sumOfBases: '4.60',
          effectiveCec: '4.70',
          totalCec: '9.20',
          baseSaturation: '50.00',
          aluminumSaturation: '2.13',
          steps: [],
          method: METODO,
        }),
      )

    return rota.fallback()
  })
}

/* ── Pior caso (break-ui) ─────────────────────────────────────────────────────────────────────── */

export const FAZENDA_LONGA = 'Agropecuária Santa Terezinha do Vale do Paranaíba'
export const TALHAO_LONGO = 'Gleba Norte 3A, pivô central irrigado'
export const LAUDO_LONGO =
  'Laudo 2026/1187, Laboratório de Análise de Solos da Universidade Federal de Uberlândia'
/** 4.000 ha × 120,55 t/ha = 482.200 t. */
export const AREA_DO_PIOR_CASO = 4000
export const PASSO_LONGO =
  'Dose de calcário corrigida pela profundidade de incorporação, pela fração da superfície coberta e pelo PRNT do produto comprado, conforme o manual da região (item 5.2.1)'

const METODO_CALAGEM = {
  code: 'LIMING_BASE_SATURATION',
  name: 'Calagem pela saturação por bases',
  formula: 'NC = (V2 − V1) × T / PRNT',
  source: 'Manual de exemplo para a suíte',
  assumptions: ['Profundidade de 20 cm'],
} as const

/** Doze camadas, de 0–10 a 110–120 cm: o seletor de camada tem de caber e a escolha, ser controlada. */
const DOZE_CAMADAS: CamadaAnalise[] = Array.from({ length: 12 }, (_, i) => ({
  ...CAMADAS[0]!,
  id: 100 + i,
  rowIndex: i,
  depthFromCm: i * 10,
  depthToCm: i * 10 + 10,
}))

const duzentosLaudos: AnaliseSolo[] = Array.from({ length: 200 }, (_, i) => ({
  ...ANALISE,
  id: 1000 + i,
  fileName: `laudo-${String(i + 1).padStart(3, '0')}-safra-${2000 + (i % 27)}.pdf`,
  createdAt: new Date(Date.UTC(2026, 0, 1) + i * 86_400_000).toISOString().slice(0, 19),
}))

interface AmostraDoCorpo {
  calcium?: number
  magnesium?: number
  potassium?: number
  potentialAcidity?: number
  potassiumUnit?: string
}
/** Os índices recebem a amostra solta no corpo; os demais métodos, dentro de `sample`. */
interface CorpoDeCalculo extends AmostraDoCorpo {
  sample?: AmostraDoCorpo
  targetBaseSaturation?: number
}

function erro400(code: string, mensagem: string) {
  return json({ status: 400, error: 'Bad Request', messages: [mensagem], code }, 400)
}

/** O cálculo do pior caso reage à entrada, como o backend: recusa o impossível e devolve dose e total. */
function respostaDoPiorCaso(
  cenario: CenarioDePiorCaso,
  caminho: string,
  metodo: string,
  bruto: string | null,
) {
  if (cenario === 'laudos-200') {
    if (caminho === '/fields/100/soil-analyses') return json(duzentosLaudos)
    if (/^\/soil-analyses\/\d+\/layers$/.test(caminho)) return json(CAMADAS)
    return null
  }
  const talhaoDoPiorCaso = {
    id: 100,
    farmId: 10,
    identification: TALHAO_LONGO,
    area: AREA_DO_PIOR_CASO,
    currentCrop: 'Soja',
    soilType: 'Latossolo',
  }
  if (caminho === '/fields/100') return json(talhaoDoPiorCaso)
  if (caminho === '/fields') return json([talhaoDoPiorCaso])
  if (caminho.startsWith('/farms'))
    return json([
      { id: 10, producerId: 1, name: FAZENDA_LONGA, city: 'Sorriso', state: 'MT', fieldCount: 2 },
    ])
  if (caminho === '/fields/100/soil-analyses')
    return json([{ ...ANALISE, fileName: LAUDO_LONGO, labName: 'Laboratório de Análise de Solos' }])
  if (caminho === '/soil-analyses/1/layers') return json(DOZE_CAMADAS)
  if (metodo !== 'POST' || !caminho.startsWith('/agro-calculations/')) return null

  const corpo = JSON.parse(bruto ?? '{}') as CorpoDeCalculo
  const amostra = corpo.sample ?? corpo
  if (amostra && amostra.calcium === 0 && amostra.magnesium === 0 && amostra.potentialAcidity === 0)
    return erro400('agro-calculation.invalid', 'A CTC a pH 7 deve ser maior que zero.')
  if (amostra?.potassium !== undefined) {
    const limite = amostra.potassiumUnit === 'MG_DM3' ? 1173 : 3
    if (amostra.potassium > limite)
      return erro400(
        'agro-calculation.out-of-range',
        `O potássio deve ser no máximo ${limite === 3 ? '3 cmolc/dm³' : '1.173 mg/dm³'}.`,
      )
  }
  if (caminho === '/agro-calculations/soil-fertility-indices')
    return json({
      sumOfBases: '4.60',
      effectiveCec: '4.70',
      totalCec: '9.20',
      baseSaturation: '50.00',
      aluminumSaturation: '2.13',
      steps: [],
      method: METODO,
    })
  if (caminho === '/agro-calculations/liming') {
    const noAlvo = corpo.targetBaseSaturation === 50
    return json({
      currentBaseSaturation: '50.00',
      targetBaseSaturation: String(corpo.targetBaseSaturation ?? 60),
      totalCec: '9.20',
      correctionFactor: '1.00',
      referenceDosePerHectareTons: noAlvo ? '0.00' : '120.55',
      dosePerHectareTons: noAlvo ? '0.00' : '120.55',
      totalTons: noAlvo ? '0.0' : '482200.0',
      steps: [
        {
          label: 'Soma de bases (SB)',
          formula: 'SB = Ca + Mg + K',
          substitution: 'SB = 3,2 + 1,1 + 0,28 = 4,58',
          unit: 'cmolc/dm³',
        },
        {
          label: PASSO_LONGO,
          formula: 'NC = (V2 − V1) × T / PRNT',
          substitution: 'NC = (60 − 50) × 9,2 / 85 = 120,55',
          unit: 't/ha',
        },
      ],
      method: METODO_CALAGEM,
    })
  }
  return null
}
