import type { Page } from '@playwright/test'

/**
 * API simulada por interceptação de rede (sem o modo demo, que mascara o que quebra):
 * só as rotas que a tela usa, com dados realistas. A senha nunca entra aqui; a sessão é
 * um token sem assinatura, lido só pelo payload.
 */
function base64url(objeto: unknown) {
  return Buffer.from(JSON.stringify(objeto)).toString('base64url')
}

function tokenDeTeste() {
  const payload = {
    name: 'Guilherme Rubatto',
    email: 'rubatto@safralogic.dev',
    preferred_username: 'grubatto',
    sub: 'teste-1',
    exp: Math.floor(Date.now() / 1000) + 86_400,
    realm_access: { roles: ['AGRONOMO', 'offline_access'] },
  }
  return `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url(payload)}.teste`
}

export interface CicloSimulado {
  id: number
  fieldId: number
  name: string
  culture: string
  startDate: string
  endDate: string | null
  status: 'ACTIVE' | 'COMPLETED'
  harvestedBags?: number | null
  salePricePerBag?: number | null
}

export function safra(
  id: number,
  name: string,
  status: 'ACTIVE' | 'COMPLETED',
  extra: Partial<CicloSimulado> = {},
): CicloSimulado {
  return {
    id,
    fieldId: 100,
    name,
    culture: 'Soja',
    startDate: status === 'ACTIVE' ? '2026-08-11' : `${2026 - id}-10-01`,
    endDate: status === 'ACTIVE' ? null : `${2027 - id}-03-10`,
    status,
    ...extra,
  }
}

const resultadoDe = (c: CicloSimulado) => ({
  cycleId: c.id,
  name: c.name,
  culture: c.culture,
  startDate: c.startDate,
  endDate: c.endDate,
  status: c.status,
  totalCost: 48250.4,
  operationsWithoutCost: 0,
  areaHectares: 148.5,
  harvestedBags: c.harvestedBags ?? null,
  salePricePerBag: c.salePricePerBag ?? null,
  costPerHectare: 324.92,
  productivityBagsPerHectare: c.harvestedBags ? c.harvestedBags / 148.5 : null,
  costPerBag: null,
  grossRevenue: null,
  operationalProfit: null,
  profitabilityPercent: null,
  breakEvenBagsPerHectare: null,
})

export interface OpcoesDaApi {
  /** Latência de cada resposta, em ms: sem ela, tudo chega no mesmo quadro e o carregando não aparece. */
  atrasoMs?: number
  /** Operações do talhão 100; sem elas a ficha mostra "Em dia". */
  operacoes?: OperacaoSimulada[]
  /** Ponto marcado do talhão; sem ele o talhão não tem localização. */
  ponto?: { latitude: number; longitude: number }
  /** Corpo de GET /ndvi/fields/{id}/series; sem ele a rota devolve lista vazia, como as demais. */
  vigor?: unknown
}

export interface OperacaoSimulada {
  id: number
  fieldId: number
  cycleId: string | null
  type: 'PLANTING' | 'SPRAYING' | 'FERTILIZING' | 'HARVESTING' | 'LIMING' | 'OTHER'
  status: 'PENDING' | 'COMPLETED'
  date: string
  time: string
}

export async function simularTalhao(
  page: Page,
  ciclos: CicloSimulado[],
  { atrasoMs = 0, operacoes = [], ponto, vigor }: OpcoesDaApi = {},
) {
  await page.addInitScript((token) => {
    sessionStorage.setItem('safraLogic_access_token', token)
    sessionStorage.setItem('safraLogic_refresh_token', 'teste-refresh')
  }, tokenDeTeste())

  const json = (corpo: unknown) => ({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(corpo),
  })
  // Os mosaicos do OpenStreetMap não entram no teste: um quadrado cinza basta para o mapa renderizar.
  await page.route('https://tile.openstreetmap.org/**', (rota) =>
    rota.fulfill({
      status: 200,
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mO8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
        'base64',
      ),
    }),
  )
  await page.route('**/api/v1/**', async (rota) => {
    const url = rota.request().url()
    const caminho = new URL(url).pathname.replace('/api/v1', '')
    if (atrasoMs > 0) await new Promise((r) => setTimeout(r, atrasoMs))
    const resultado = /^\/cycles\/(\d+)\/result$/.exec(caminho)
    if (resultado) {
      const c = ciclos.find((x) => x.id === Number(resultado[1]))
      return rota.fulfill(json(c ? resultadoDe(c) : {}))
    }
    if (/\/cycles\/results$/.test(caminho)) return rota.fulfill(json([]))
    if (/\/cycles\/\d+\/(operations|visits)/.test(caminho))
      return rota.fulfill(json({ content: [] }))
    if (/^\/fields\/100\/cycles$/.test(caminho)) return rota.fulfill(json(ciclos))
    if (caminho === '/fields/100') return rota.fulfill(json(talhao(ponto)))
    if (caminho === '/ndvi/fields/100/series' && vigor) return rota.fulfill(json(vigor))
    if (caminho === '/operations') return rota.fulfill(json(operacoes))
    if (caminho === '/fields') return rota.fulfill(json(talhoes(ponto)))
    if (caminho === '/producers') return rota.fulfill(json(PRODUTORES))
    if (caminho.startsWith('/farms')) return rota.fulfill(json(FAZENDAS))
    return rota.fulfill(json([]))
  })
}

const PRODUTORES = [
  {
    id: 1,
    name: 'Aldo Menezes Teixeira',
    document: '123.456.789-09',
    whatsapp: '(66) 99912-3456',
    email: 'aldo@boavista.example.com',
  },
  {
    id: 2,
    name: 'Cooperativa Agrícola Vale do Araguaia Ltda',
    document: '12.345.678/0001-95',
    whatsapp: '',
    email: '',
  },
]
const FAZENDAS = [
  {
    id: 10,
    producerId: 1,
    name: 'Fazenda Boa Vista',
    city: 'Sorriso',
    state: 'MT',
    fieldCount: 2,
  },
  {
    id: 11,
    producerId: 2,
    name: 'Fazenda Santa Luzia do Norte',
    city: 'Lucas do Rio Verde',
    state: 'MT',
    fieldCount: 1,
  },
]
function talhoes(ponto?: { latitude: number; longitude: number }) {
  return [
    talhao(ponto),
    {
      id: 101,
      farmId: 10,
      identification: 'Talhão 13',
      area: 96.2,
      currentCrop: 'Milho',
      soilType: 'Argissolo',
    },
    {
      id: 102,
      farmId: 11,
      identification: 'Talhão Norte, beira do córrego',
      area: 210,
      currentCrop: null,
      soilType: 'Latossolo',
    },
  ]
}

function talhao(ponto?: { latitude: number; longitude: number }) {
  return {
    ...ponto,
    id: 100,
    farmId: 10,
    identification: 'Talhão 12',
    area: 148.5,
    currentCrop: 'Soja',
    soilType: 'Latossolo',
  }
}
