import { expect, test, type Page, type Route } from '@playwright/test'
import { esperarTelaPronta, fotografar, inspecionar } from './inspecao'

/*
 * Resultado da safra: o bloco "Falta para fechar a conta" e o diálogo "Informar custo".
 * Sem login real: o app roda SEM o modo demo, com uma sessão só de payload, e as rotas da API
 * que a tela chama são interceptadas aqui com dados realistas. Prova a tela e o comportamento,
 * não o servidor (o backend tem os próprios testes).
 */

const CASOS = {
  nenhuma: 0,
  uma: 1,
  trinta: 30,
  completo: -1,
} as const

type Caso = keyof typeof CASOS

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

function resultado(caso: Caso, status: 'ACTIVE' | 'COMPLETED') {
  const sem = CASOS[caso]
  const completo = caso === 'completo'
  return {
    cycleId: 1,
    name: 'Safra Soja 2026/27',
    culture: 'Soja',
    startDate: '2026-10-01',
    endDate: null,
    status,
    totalCost: completo ? 1234567.89 : sem === 30 ? 18400.5 : null,
    operationsWithoutCost: Math.max(sem, 0),
    areaHectares: 120.5,
    harvestedBags: completo ? 7230 : null,
    salePricePerBag: completo ? 118.5 : null,
    costPerHectare: completo ? 10245.77 : null,
    productivityBagsPerHectare: completo ? 60 : null,
    costPerBag: completo ? 170.74 : null,
    grossRevenue: completo ? 856755 : null,
    operationalProfit: completo ? -377812.89 : null,
    profitabilityPercent: completo ? -44.1 : null,
    breakEvenBagsPerHectare: completo ? 86.46 : null,
  }
}

function operacoes(qtd: number) {
  return Array.from({ length: qtd }, (_, i) => ({
    id: i + 1,
    fieldId: 100,
    cycleId: '1',
    type: ['SPRAYING', 'FERTILIZING', 'PLANTING'][i % 3],
    status: i % 7 === 6 ? 'COMPLETED' : 'PENDING',
    date: `2026-10-${String((i % 28) + 1).padStart(2, '0')}`,
    time: '08:00:00',
    area: 120.5,
    productDescription:
      i === 0 ? `Fungicida sistêmico ${'AmploEspectro'.repeat(9)}` : undefined, // pior caso: 130 caracteres, quase sem espaço
  }))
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

async function preparar(
  page: Page,
  caso: Caso,
  status: 'ACTIVE' | 'COMPLETED' = 'ACTIVE',
) {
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
  const sem = Math.max(CASOS[caso], 0)
  const removidas = new Set<number>()
  await page.route('**/api/v1/**', (route) => {
    const url = new URL(route.request().url())
    const caminho = url.pathname.replace('/api/v1', '')
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers: CORS })
    if (route.request().method() === 'PUT' && /\/operations\/\d+$/.test(caminho))
      return json(route, operacoes(1)[0])
    if (caminho === '/producers') return json(route, [PRODUTOR])
    if (caminho === '/farms') return json(route, [FAZENDA])
    if (caminho === '/fields') return json(route, [TALHAO])
    if (/^\/fields\/100$/.test(caminho)) return json(route, TALHAO)
    if (caminho === '/fields/100/cycles') return json(route, [safra(status)])
    if (caminho === '/fields/100/cycles/results')
      return json(route, [resultado(caso, status)])
    if (caminho === '/cycles/1/result') return json(route, resultado(caso, status))
    if (
      route.request().method() === 'PATCH' &&
      /\/operations\/\d+\/cost$/.test(caminho)
    ) {
      removidas.add(Number(/operations\/(\d+)\/cost/.exec(caminho)?.[1]))
      return json(route, operacoes(1)[0])
    }
    if (caminho === '/cycles/1/operations' && url.searchParams.get('withoutCost')) {
      const todas = operacoes(sem).filter((o) => !removidas.has(o.id))
      const pagina = Number(url.searchParams.get('page') ?? 0)
      return json(route, {
        content: todas.slice(pagina * 20, pagina * 20 + 20),
        page: {
          size: 20,
          number: pagina,
          totalElements: todas.length,
          totalPages: Math.ceil(todas.length / 20),
        },
      })
    }
    if (caminho === '/cycles/1/operations') return json(route, operacoes(sem))
    if (caminho === '/operations') return json(route, operacoes(sem))
    return json(route, [])
  })
}

async function abrirSafras(page: Page) {
  await page.goto('/talhoes/100?aba=safras')
  await esperarTelaPronta(page)
  await page.getByRole('region', { name: /Resultado da safra/ }).waitFor()
}

for (const caso of ['nenhuma', 'uma', 'trinta', 'completo'] as const) {
  test(`resultado da safra, ${caso} operação sem custo`, async ({ page }, info) => {
    const largura = info.project.use.viewport?.width ?? 0
    await preparar(page, caso)
    await abrirSafras(page)
    const caixa = page.getByRole('region', { name: /Resultado da safra/ })
    const bloco = caixa.getByRole('heading', { name: 'Falta para fechar a conta' })
    if (caso === 'completo') await expect(bloco).toHaveCount(0)
    else {
      await expect(bloco).toBeVisible()
      await expect(
        caixa.getByRole('button', {
          name: caso === 'nenhuma' ? 'Lançar colheita' : 'Informar custo',
        }),
      ).toBeVisible()
    }
    // Uma ação de colheita só na tela: na pendência (sem colheita) ou no cabeçalho (com colheita).
    await expect(caixa.getByRole('button', { name: /colheita/i })).toHaveCount(1)
    // Da caixa do resultado: sem rolagem lateral e todo botão com 44 px de toque abaixo de 1024.
    const medidas = await caixa.evaluate((el) => {
      const botoes = [...el.querySelectorAll('button')].map((b) =>
        b.getBoundingClientRect(),
      )
      return {
        sobra:
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
        passaDaBorda: el.getBoundingClientRect().right > window.innerWidth + 1,
        menorAltura: Math.min(...botoes.map((b) => b.height)),
      }
    })
    expect(medidas.sobra).toBeLessThanOrEqual(0)
    expect(medidas.passaDaBorda).toBe(false)
    if (largura < 1024) expect(medidas.menorAltura).toBeGreaterThanOrEqual(44)
    // O resto da página (trilha, linha do tempo) tem achados que já existiam: ficam no relatório.
    await info.attach('inspecao-da-pagina', {
      body: JSON.stringify(await inspecionar(page)),
      contentType: 'application/json',
    })
    if (caso === 'trinta' || caso === 'completo')
      await fotografar(page, info.outputPath(`resultado-${caso}-${largura}.jpg`))
  })
}

test('safra encerrada diz o que falta e não oferece ação', async ({ page }) => {
  await preparar(page, 'trinta', 'COMPLETED')
  await abrirSafras(page)
  const caixa = page.getByRole('region', { name: /Resultado da safra/ })
  await expect(caixa.getByText(/Informe o custo de 30 operações/)).toBeVisible()
  await expect(caixa.getByRole('button', { name: 'Informar custo' })).toHaveCount(0)
  await expect(caixa.getByText(/Safra encerrada: não dá mais para alterar/)).toBeVisible()
})

test('Informar custo abre a lista, com foco no diálogo e sem rolagem horizontal', async ({
  page,
}, info) => {
  const largura = info.project.use.viewport?.width ?? 0
  await preparar(page, 'trinta')
  await abrirSafras(page)
  await page.getByRole('button', { name: 'Informar custo' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Informar custo das operações' })
  await expect(dialogo).toBeVisible()
  const primeira = dialogo.getByRole('textbox', { name: /Pulverização, 01\/10\/2026/ })
  await expect(primeira).toBeVisible()
  await expect(dialogo.getByText('Custo da operação (R$)').first()).toBeVisible()
  await expect(dialogo.getByText(/Página 1 de 2, mostrando 1–20 de 30/)).toBeVisible()
  // Alvo de toque: o campo e o Salvar de cada linha têm 44 px abaixo de 1024 px.
  if (largura < 1024) {
    const alturas = await dialogo
      .locator('li input, li button')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))
    expect(Math.min(...alturas)).toBeGreaterThanOrEqual(44)
  }
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(sobra).toBeLessThanOrEqual(0)
  await fotografar(page, info.outputPath(`informar-custo-${largura}.jpg`))
  // Salva uma linha: ela sai da lista e o total cai para 29.
  await primeira.fill('1.234,50')
  await dialogo
    .getByRole('button', { name: /Salvar custo, Pulverização de 01\/10\/2026/ })
    .click()
  await expect(dialogo.getByText(/mostrando 1–20 de 29/)).toBeVisible()
})
