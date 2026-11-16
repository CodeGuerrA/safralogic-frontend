import { expect, test, type Page, type Route } from '@playwright/test'
import { esperarTelaPronta, fotografar, inspecionar } from './inspecao'

/*
 * Preço esperado da saca no resultado da safra: a pendência, o diálogo, a linha "Ponto de equilíbrio" com a origem
 * do preço e a edição/remoção. Sem login real: o app roda sem o modo demo, com sessão só de payload, e a API é
 * interceptada com estado (o PATCH muda o resultado que o GET devolve). Prova a tela e o comportamento; a conta é
 * do backend (SeasonResultTest).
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
  id: 100,
  farmId: 10,
  identification: 'Talhão 12',
  area: 120.5,
  currentCrop: 'Soja',
  soilType: 'Argiloso',
}

function safra(status: 'ACTIVE' | 'COMPLETED') {
  return {
    id: 1,
    fieldId: 100,
    name: 'Safra Soja 2026/27',
    culture: 'Soja',
    startDate: '2026-10-01',
    endDate: status === 'COMPLETED' ? '2027-03-20' : null,
    status,
  }
}

const CUSTO_POR_HECTARE = 152.7

/** O que o servidor devolve: o ponto de equilíbrio sai do preço esperado (custo por hectare ÷ preço). */
function resultado(esperado: number | null) {
  return {
    cycleId: 1,
    name: 'Safra Soja 2026/27',
    culture: 'Soja',
    startDate: '2026-10-01',
    endDate: null,
    status: 'ACTIVE',
    totalCost: 18400.5,
    operationsWithoutCost: 0,
    areaHectares: 120.5,
    harvestedBags: null,
    salePricePerBag: null,
    costPerHectare: CUSTO_POR_HECTARE,
    productivityBagsPerHectare: null,
    costPerBag: null,
    grossRevenue: null,
    operationalProfit: null,
    profitabilityPercent: null,
    breakEvenBagsPerHectare:
      esperado === null ? null : Math.round((CUSTO_POR_HECTARE / esperado) * 100) / 100,
    expectedSalePricePerBag: esperado,
    breakEvenPriceSource: esperado === null ? null : 'EXPECTED',
  }
}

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
  const estado = { esperado: null as number | null }
  const patches: unknown[] = []
  await page.route('**/api/v1/**', (route) => {
    const url = new URL(route.request().url())
    const caminho = url.pathname.replace('/api/v1', '')
    const metodo = route.request().method()
    if (metodo === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    if (metodo === 'PATCH' && caminho === '/cycles/1/expected-price') {
      const corpo = route.request().postDataJSON() as {
        expectedSalePricePerBag: number | null
      }
      patches.push(corpo)
      estado.esperado = corpo.expectedSalePricePerBag
      return json(route, { ...safra('ACTIVE'), expectedSalePricePerBag: estado.esperado })
    }
    if (caminho === '/producers') return json(route, [PRODUTOR])
    if (caminho === '/farms') return json(route, [FAZENDA])
    if (caminho === '/fields') return json(route, [TALHAO])
    if (/^\/fields\/100$/.test(caminho)) return json(route, TALHAO)
    if (caminho === '/fields/100/cycles')
      return json(route, [
        { ...safra('ACTIVE'), expectedSalePricePerBag: estado.esperado },
      ])
    if (caminho === '/fields/100/cycles/results')
      return json(route, [resultado(estado.esperado)])
    if (caminho === '/cycles/1/result') return json(route, resultado(estado.esperado))
    return json(route, [])
  })
  return { patches }
}

async function abrirSafras(page: Page) {
  await page.goto('/talhoes/100?aba=safras')
  await esperarTelaPronta(page)
  await page.getByRole('region', { name: /Resultado da safra/ }).waitFor()
}

/** Sem rolagem lateral, nada além da borda e, abaixo de 1024 px, botões de 44 px no mínimo. */
async function conferirMedidas(page: Page, largura: number) {
  const caixa = page.getByRole('region', { name: /Resultado da safra/ })
  const medidas = await caixa.evaluate((el) => {
    const botoes = [...el.querySelectorAll('button')].map((b) =>
      b.getBoundingClientRect(),
    )
    return {
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      passaDaBorda: el.getBoundingClientRect().right > window.innerWidth + 1,
      menorAltura: Math.min(...botoes.map((b) => b.height)),
    }
  })
  expect(medidas.sobra).toBeLessThanOrEqual(0)
  expect(medidas.passaDaBorda).toBe(false)
  if (largura < 1024) expect(medidas.menorAltura).toBeGreaterThanOrEqual(44)
}

test('informar, alterar e apagar o preço esperado muda o ponto de equilíbrio', async ({
  page,
}, info) => {
  const largura = info.project.use.viewport?.width ?? 0
  const { patches } = await preparar(page)
  await abrirSafras(page)
  const caixa = page.getByRole('region', { name: /Resultado da safra/ })

  // Antes do preço: a pendência, e o ponto de equilíbrio sem valor.
  await expect(caixa.getByText('Informe o preço esperado da saca')).toBeVisible()
  await conferirMedidas(page, largura)
  await caixa.screenshot({ path: info.outputPath(`depois-sem-preco-${largura}.png`) })

  // Informar.
  await caixa.getByRole('button', { name: 'Informar preço esperado' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Informar preço esperado' })
  await expect(dialogo).toBeVisible()
  // O foco entra no diálogo (o Radix o leva ao primeiro item, como nos outros diálogos do portal).
  await expect(dialogo.locator(':focus')).toHaveCount(1)
  const semRolagem = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(semRolagem).toBeLessThanOrEqual(0)
  await fotografar(page, info.outputPath(`dialogo-${largura}.jpg`))
  await page.screenshot({ path: info.outputPath(`depois-dialogo-${largura}.png`) })
  await dialogo.getByLabel(/Preço esperado da saca/).fill('120,00')
  await dialogo.getByRole('button', { name: 'Salvar preço' }).click()
  await expect(dialogo).toBeHidden()
  expect(patches).toEqual([{ expectedSalePricePerBag: 120 }])

  // Depois: 152,70 ÷ 120,00 = 1,27 sc/ha, dizendo de onde veio o preço.
  await expect(caixa.getByText('1,27 sc/ha')).toBeVisible()
  await expect(caixa.getByText('com o preço esperado de R$ 120,00')).toBeVisible()
  await expect(caixa.getByText('Informe o preço esperado da saca')).toHaveCount(0)
  await conferirMedidas(page, largura)
  // O aviso "Preço esperado salvo" cobre o pé da caixa até sumir: a foto sai sem ele.
  await expect(page.getByText('Preço esperado salvo')).toBeHidden({ timeout: 10_000 })
  await caixa.screenshot({ path: info.outputPath(`depois-com-preco-${largura}.png`) })

  // Alterar: 152,70 ÷ 100,00 = 1,53 sc/ha.
  await caixa.getByRole('button', { name: 'Alterar preço' }).click()
  const alterar = page.getByRole('dialog', { name: 'Alterar preço esperado' })
  await alterar.getByLabel(/Preço esperado da saca/).fill('100')
  await alterar.getByRole('button', { name: 'Salvar preço' }).click()
  await expect(alterar).toBeHidden()
  await expect(caixa.getByText('1,53 sc/ha')).toBeVisible()
  await expect(caixa.getByText('com o preço esperado de R$ 100,00')).toBeVisible()

  // Apagar: volta a pendência.
  await caixa.getByRole('button', { name: 'Alterar preço' }).click()
  const apagar = page.getByRole('dialog', { name: 'Alterar preço esperado' })
  await apagar.getByRole('button', { name: 'Apagar preço esperado' }).click()
  await expect(apagar).toBeHidden()
  await expect(caixa.getByText('Informe o preço esperado da saca')).toBeVisible()
  expect(patches.at(-1)).toEqual({ expectedSalePricePerBag: null })

  await info.attach('inspecao-da-pagina', {
    body: JSON.stringify(await inspecionar(page)),
    contentType: 'application/json',
  })
})

test('preço zero é recusado no campo e nada é enviado', async ({ page }) => {
  const { patches } = await preparar(page)
  await abrirSafras(page)
  await page.getByRole('button', { name: 'Informar preço esperado' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Informar preço esperado' })
  await dialogo.getByLabel(/Preço esperado da saca/).fill('0')
  await dialogo.getByRole('button', { name: 'Salvar preço' }).click()
  await expect(dialogo.getByRole('alert')).toHaveText(
    'Digite um preço maior que zero, ou deixe em branco para apagar.',
  )
  expect(patches).toEqual([])
})
