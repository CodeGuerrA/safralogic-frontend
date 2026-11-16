import { expect, test, type Page, type Route } from '@playwright/test'
import { esperarTelaPronta, fotografar, inspecionar } from './inspecao'

/*
 * Três pontos do teste real do estoque: o resumo da finalização que somava o insumo ao custo sem
 * mostrar, o extrato que dizia "Operação 12" e o resultado da safra que não dizia a área da conta.
 * Sem login real: sessão só de payload e rotas da API interceptadas com os dados do teste real
 * (Talhão 01, Teste - Ureia, adubação de 16/11/2026). Prova a tela, não o servidor.
 */

const FAZENDA = {
  id: 10,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Rio Verde',
  state: 'GO',
  fieldCount: 1,
}
const PRODUTOR = {
  id: 1,
  name: 'Aleksandra Wiśniewska-Kowalczyk',
  document: '12345678909',
  whatsapp: '',
  email: '',
}
const TALHAO = {
  id: 1,
  farmId: 10,
  identification: 'Talhão 01',
  area: 120.5,
  currentCrop: 'Soja',
  soilType: 'Argiloso',
}
const SAFRA = {
  id: 1,
  fieldId: 1,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
  harvestedBags: 8000,
  harvestedAreaHectares: 100,
  salePricePerBag: 118.5,
}
const RESULTADO = {
  cycleId: 1,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
  totalCost: 170,
  operationsWithoutCost: 0,
  areaHectares: 100,
  harvestedBags: 8000,
  salePricePerBag: 118.5,
  costPerHectare: 1.7,
  productivityBagsPerHectare: 80,
  costPerBag: 0.02,
  grossRevenue: 948000,
  operationalProfit: 947830,
  profitabilityPercent: 99.98,
  breakEvenBagsPerHectare: 0.01,
}
const OPERACAO = {
  id: 12,
  fieldId: 1,
  cycleId: '1',
  type: 'FERTILIZING',
  status: 'PENDING',
  date: '2026-11-16',
  time: '08:00:00',
  area: 120.5,
  productDescription: 'Ureia',
}
const INSUMO = {
  id: 1,
  farmId: 10,
  name: 'Teste - Ureia',
  category: 'FERTILIZER',
  unit: 'KG',
  balance: 450,
  averageCost: 3.2,
  stockValue: 1440,
  minimumBalance: null,
  status: 'OK',
}
const INSUMO_DA_OPERACAO = {
  itemId: 1,
  itemName: 'Teste - Ureia',
  unit: 'KG',
  quantity: 50,
  balance: 500,
  shortage: 0,
  unitCost: 3.2,
  cost: 160,
  consumed: false,
}
const LANCAMENTOS = [
  {
    id: 3,
    itemId: 1,
    type: 'OUTPUT',
    quantity: -50,
    unitCost: 3.2,
    totalCost: -160,
    occurredOn: '2026-11-16',
    operationId: 12,
    operation: {
      id: 12,
      type: 'FERTILIZING',
      date: '2026-11-16',
      fieldId: 1,
      fieldName: 'Talhão 01',
    },
  },
  {
    id: 2,
    itemId: 1,
    type: 'OUTPUT',
    quantity: -5,
    unitCost: 3.2,
    totalCost: -16,
    occurredOn: '2026-11-12',
    operationId: 9,
    operation: null,
  },
  {
    id: 1,
    itemId: 1,
    type: 'ENTRY',
    quantity: 500,
    unitCost: 3.2,
    totalCost: 1600,
    occurredOn: '2026-11-10',
    note: 'Compra inicial',
  },
]

/** A API real fica em outra origem (8092): a resposta interceptada precisa dos cabeçalhos de CORS. */
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
}

const json = (route: Route, corpo: unknown) =>
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: CORS,
    body: JSON.stringify(corpo),
  })

const pagina = <T>(content: T[]) => ({
  content,
  page: { number: 0, size: 20, totalElements: content.length, totalPages: 1 },
})

async function preparar(page: Page) {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const token = `${b64({ alg: 'none' })}.${b64({
    name: 'Guilherme Rubatto',
    email: 'rubatto@safralogic.dev',
    sub: 'teste-1',
    exp: Math.floor(Date.now() / 1000) + 86_400,
    realm_access: { roles: ['AGRONOMO'] },
  })}.x`
  await page.addInitScript((t) => {
    sessionStorage.setItem('safraLogic_access_token', t)
    sessionStorage.setItem('safraLogic_refresh_token', 'x')
  }, token)
  await page.route('**/api/v1/**', (route) => {
    const url = new URL(route.request().url())
    const caminho = url.pathname.replace('/api/v1', '')
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers: CORS })
    if (caminho === '/producers') return json(route, [PRODUTOR])
    if (caminho === '/farms') return json(route, [FAZENDA])
    if (caminho === '/fields') return json(route, [TALHAO])
    if (caminho === '/fields/1') return json(route, TALHAO)
    if (caminho === '/fields/1/cycles') return json(route, [SAFRA])
    if (caminho === '/fields/1/cycles/results') return json(route, [RESULTADO])
    if (caminho === '/cycles/1/result') return json(route, RESULTADO)
    if (caminho === '/cycles/1/operations') return json(route, [OPERACAO])
    if (caminho === '/operations') return json(route, [OPERACAO])
    if (caminho === '/operations/12/inputs') return json(route, [INSUMO_DA_OPERACAO])
    if (caminho === '/inventory-items/1') return json(route, INSUMO)
    if (caminho === '/inventory-items/1/movements') return json(route, pagina(LANCAMENTOS))
    return json(route, [])
  })
}

function semRolagemLateral(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

test('o resumo de finalizar separa o custo informado, o dos insumos e o total', async ({
  page,
}, info) => {
  const largura = info.project.use.viewport?.width ?? 0
  await preparar(page)
  await page.goto('/talhoes/1?aba=operacoes')
  await esperarTelaPronta(page)
  await page.getByText('Adubação').first().click()
  await page.getByRole('button', { name: 'Finalizar' }).first().click()
  const dialogo = page.getByRole('dialog', { name: 'Finalizar operação' })
  await expect(dialogo).toBeVisible()
  await expect(dialogo.getByText('Teste - Ureia').first()).toBeVisible()
  const resumo = dialogo.getByRole('complementary', { name: 'Resumo da operação' })
  if (await resumo.isVisible()) {
    await expect(resumo).toContainText('Sem custo informado')
    await expect(resumo).toContainText('Insumos do estoque')
    await expect(resumo).toContainText('Custo total da operação')
    await expect(resumo).toContainText('160,00')
  }
  expect(await semRolagemLateral(page)).toBeLessThanOrEqual(0)
  await dialogo.getByText('Resumo da operação').first().scrollIntoViewIfNeeded()
  await fotografar(page, info.outputPath(`finalizar-${largura}.jpg`))
})

test('o extrato diz de qual operação veio a saída e leva até ela', async ({ page }, info) => {
  const largura = info.project.use.viewport?.width ?? 0
  await preparar(page)
  await page.goto('/estoque/1')
  await esperarTelaPronta(page)
  const link = page.getByRole('link', { name: /Adubação de 16\/11\/2026, Talhão 01/ })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', '/talhoes/1?aba=operacoes')
  await expect(page.getByText('Operação excluída')).toBeVisible()
  await expect(page.getByText(/Operação 12/)).toHaveCount(0)
  expect(await semRolagemLateral(page)).toBeLessThanOrEqual(0)
  await info.attach('inspecao', {
    body: JSON.stringify(await inspecionar(page)),
    contentType: 'application/json',
  })
  await page.getByRole('table').screenshot({ path: info.outputPath(`extrato-${largura}.jpg`), type: 'jpeg', quality: 70 })
})

test('o resultado da safra diz sobre qual área o custo por hectare foi dividido', async ({
  page,
}, info) => {
  const largura = info.project.use.viewport?.width ?? 0
  await preparar(page)
  await page.goto('/talhoes/1?aba=safras')
  await esperarTelaPronta(page)
  const caixa = page.getByRole('region', { name: /Resultado da safra/ })
  await expect(caixa.getByText('Área da conta')).toBeVisible()
  await expect(caixa.getByText('100 ha colhidos')).toBeVisible()
  expect(await semRolagemLateral(page)).toBeLessThanOrEqual(0)
  await caixa.screenshot({ path: info.outputPath(`resultado-${largura}.jpg`), type: 'jpeg', quality: 70 })
})
