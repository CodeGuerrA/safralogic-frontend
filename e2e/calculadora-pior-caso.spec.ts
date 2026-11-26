import { expect, test, type Page } from '@playwright/test'
import {
  FAZENDA_LONGA,
  LAUDO_LONGO,
  TALHAO_LONGO,
  simularCalculadora,
  type CenarioDePiorCaso,
} from './calculadoraApoio'
import { esperarTelaPronta, fotografar, inspecionar } from './inspecao'

/*
 * Pior caso da calculadora (break-ui): nomes enormes, 12 camadas, 200 laudos, K absurdo, CTC 0, V2 = V1,
 * dose de 120,55 t/ha com 482.200,0 t na área e um passo de 180 caracteres. Entra pela API simulada, nunca
 * pela marcação. Roda só em 320, 390 e 1440 px; cada caso confere a régua de layout (e2e/inspecao.ts).
 * Com PRINTS_DIR, fotografa a tela do pior caso (pior-caso-<largura>.png).
 */
const LARGURAS_DO_PIOR_CASO = [320, 390, 1440]
test.skip(
  ({ viewport }) => !LARGURAS_DO_PIOR_CASO.includes(viewport?.width ?? 0),
  'o pior caso roda em 320, 390 e 1440 px',
)

async function abrir(page: Page, cenario: CenarioDePiorCaso | 'sem-laudo') {
  await simularCalculadora(page, cenario)
  await page.goto('/talhoes/100/calculadora')
  await esperarTelaPronta(page)
}

async function semProblemas(page: Page) {
  // A rolagem que o preenchimento deixou não é defeito de layout: mede-se a tela do topo.
  await page.evaluate(() => {
    for (const e of [document.scrollingElement, document.querySelector('main')]) {
      if (e) e.scrollTop = 0
    }
  })
  const resultado = await inspecionar(page)
  expect(resultado.problemas).toEqual([])
}

async function preencher(page: Page, campos: Record<string, string>) {
  for (const [id, valor] of Object.entries(campos)) await page.locator(`#${id}`).fill(valor)
}

test('h1 e trilha: quebra sem corte, trilha com title e o botão do histórico não é empurrado', async ({ page }) => {
  await abrir(page, 'pior-caso')
  const h1 = page.getByRole('heading', { level: 1 })
  await expect(h1).toHaveText(`Calculadora do talhão ${TALHAO_LONGO}`)
  const caixa = (await h1.boundingBox())!
  const linhas = await h1.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))
  // Em 1440 px cabe em 2 linhas; em celular quebra mais, mas nunca corta (a régua abaixo confere).
  if ((page.viewportSize()?.width ?? 0) >= 1440) expect(linhas).toBeLessThanOrEqual(2)
  expect(caixa.width).toBeGreaterThan(0)
  await expect(page.getByRole('navigation', { name: 'Trilha' }).getByTitle(FAZENDA_LONGA)).toBeVisible()
  const botao = page.getByRole('link', { name: 'Histórico de cálculos' })
  const b = (await botao.boundingBox())!
  expect(b.x).toBeGreaterThanOrEqual(0)
  expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await semProblemas(page)
})

test('laudo de nome enorme e 12 camadas: o seletor cabe e a camada escolhida fica controlada', async ({ page }) => {
  await abrir(page, 'pior-caso')
  const laudo = page.getByLabel('Preencher a partir de um laudo')
  await laudo.selectOption('1')
  await expect(laudo).toHaveValue('1')
  await expect(laudo.locator('option:checked')).toContainText(LAUDO_LONGO)
  const camada = page.locator('#calculadora-camada')
  await expect(camada.locator('option')).toHaveCount(13)
  await camada.selectOption({ index: 4 })
  await expect(camada).toHaveValue('3')
  // Trocar de laudo (e voltar) limpa a escolha: nada de camada herdada do outro laudo (M4).
  await laudo.selectOption('')
  await laudo.selectOption('1')
  await expect(page.locator('#calculadora-camada')).toHaveValue('')
  await semProblemas(page)
})

test('sem laudo: o vazio diz isso e leva para enviar o laudo', async ({ page }) => {
  await abrir(page, 'sem-laudo')
  await expect(page.getByText('Nenhum laudo lido neste talhão')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Enviar laudo' })).toHaveAttribute('href', /aba=laudos/)
  await semProblemas(page)
})

test('200 laudos: o seletor segue usável, do mais recente ao mais antigo', async ({ page }) => {
  await abrir(page, 'laudos-200')
  const laudo = page.getByLabel('Preencher a partir de um laudo')
  await expect(laudo.locator('option')).toHaveCount(201)
  await expect(laudo.locator('option').nth(1)).toHaveText(/laudo-200-/)
  await semProblemas(page)
})

test('potássio: 9999 recusa no campo; 117 mg/dm³ sai com a unidade; acima do limite recusa no campo', async ({ page }) => {
  await abrir(page, 'pior-caso')
  await page.getByRole('radio', { name: /^Índices/ }).click()
  await preencher(page, {
    'amostra-calcium': '3,2',
    'amostra-magnesium': '1,1',
    'amostra-potentialAcidity': '4,6',
    'amostra-potassium': '9999',
  })
  await page.locator('#amostra-potassium').blur()
  await expect(page.getByText(/O potássio deve ser no máximo 3 cmolc\/dm³/).first()).toBeVisible()
  await expect(page.locator('#amostra-potassium')).toHaveAttribute('aria-invalid', 'true')

  await page.locator('#amostra-potassium-unidade').selectOption('MG_DM3')
  const pedido = page.waitForRequest(
    (r) => r.url().endsWith('/agro-calculations/soil-fertility-indices') && r.method() === 'POST' && r.postData()?.includes('"potassium":117') === true,
  )
  await page.locator('#amostra-potassium').fill('117')
  const enviado = await pedido
  const corpo = JSON.parse(enviado.postData()!)
  expect((corpo.sample ?? corpo).potassiumUnit).toBe('MG_DM3')
  await expect(page.getByLabel('Unidade do potássio')).toHaveValue('MG_DM3')
  await semProblemas(page)
})

test('CTC 0: frase do backend, sem texto cru, e a conta segue guardada', async ({ page }) => {
  await abrir(page, 'pior-caso')
  await page.getByRole('radio', { name: /^Índices/ }).click()
  await preencher(page, {
    'amostra-calcium': '0',
    'amostra-magnesium': '0',
    'amostra-potassium': '0',
    'amostra-potentialAcidity': '0',
  })
  const visor = page.getByRole('region', { name: /Índices/ })
  await expect(visor.getByRole('alert')).toContainText('A CTC a pH 7 deve ser maior que zero.')
  await expect(page.getByText(/Failed to fetch|Internal Server/)).toHaveCount(0)
  await semProblemas(page)
})

test('V2 igual a V1, dose de 120,55 t/ha e 482.200,0 t na área, passo de 180 caracteres', async ({ page }, info) => {
  await abrir(page, 'pior-caso')
  await page.getByLabel('Preencher a partir de um laudo').selectOption('1')
  await page.locator('#calculadora-camada').selectOption({ index: 1 })
  await preencher(page, { 'calcario-prnt': '85', 'calagem-v2': '50' })
  const visor = page.getByRole('region', { name: /Calagem/ })
  await expect(visor).toContainText('Não precisa de calagem: a saturação já está no alvo.')

  await page.locator('#calagem-v2').fill('60')
  await expect(visor).toContainText('120,55')
  await expect(visor).toContainText('Total na área: 482.200,0 t')
  const cabe = await visor.evaluate((el) => el.scrollWidth <= el.clientWidth)
  expect(cabe).toBe(true)

  const passos = page.getByRole('list', { name: 'Passo a passo do cálculo' })
  await expect(passos).toBeVisible()
  const linha = passos.getByRole('listitem').last()
  const numero = linha.locator('strong')
  await expect(numero).toHaveText('120,55')
  const quebra = await numero.evaluate((el) => getComputedStyle(el.parentElement!).whiteSpace)
  expect(quebra).toBe('nowrap')
  await semProblemas(page)

  if (process.env.PRINTS_DIR)
    await fotografar(page, `${process.env.PRINTS_DIR}/pior-caso-${info.project.use.viewport!.width}.png`)
})

test('um teor faltando: "Falta 1 de 4 teores" no singular', async ({ page }) => {
  await abrir(page, 'pior-caso')
  await page.getByRole('radio', { name: /^Índices/ }).click()
  await preencher(page, {
    'amostra-calcium': '3,2',
    'amostra-magnesium': '1,1',
    'amostra-potassium': '0,28',
  })
  await expect(page.getByText('Falta 1 de 4 teores').first()).toBeVisible()
  await semProblemas(page)
})
