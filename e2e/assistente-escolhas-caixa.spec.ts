import { expect, test, type Page, type Route } from '@playwright/test'
import { esperarFimDasAnimacoes, esperarTelaPronta, inspecionar } from './inspecao'

/*
 * Pergunta de escolha do assistente (o laudo do talhão) nas 9 larguras, com a API interceptada.
 * A caixa leva a pergunta no topo, as opções numeradas e o rodapé; Copiar e Gerar de novo não
 * aparecem numa pergunta de escolha.
 */

const PASTA_PRINTS = process.env.PASTA_PRINTS
const ROTULO_FOTO = process.env.ROTULO_FOTO ?? 'depois'

const base64url = (objeto: unknown) => Buffer.from(JSON.stringify(objeto)).toString('base64url')

function tokenDeTeste() {
  const payload = {
    name: 'Ana Souza',
    email: 'ana@exemplo.test',
    preferred_username: 'ana',
    sub: 'teste-1',
    exp: Math.floor(Date.now() / 1000) + 86_400,
    realm_access: { roles: ['AGRONOMO'] },
  }
  return `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url(payload)}.x`
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
}

/** O que o backend passa a mandar: só a pergunta no texto, o nome no rótulo e a leitura no detalhe. */
const PERGUNTA_DO_LAUDO = [
  { delta: 'Qual laudo do talhão Talhão 01 você quer usar?' },
  {
    event: 'choices',
    items: [
      { label: 'laudo-cerrado-2-camadas.pdf', value: 'Usar o laudo "laudo-cerrado-2-camadas.pdf" (1º da lista)', detail: 'Lido em 27/08/2026, 10h09' },
      { label: 'laudo-cerrado-2-camadas.pdf', value: 'Usar o laudo "laudo-cerrado-2-camadas.pdf" (2º da lista)', detail: 'Lido em 27/08/2026, 10h09' },
      { label: 'laudo-real-laboratorio.pdf', value: 'Usar o laudo "laudo-real-laboratorio.pdf"', detail: 'Lido em 27/08/2026' },
    ],
  },
]

/** O que o backend manda hoje: a lista repetida no texto e o número dentro do rótulo. */
const PERGUNTA_DE_HOJE = [
  {
    delta:
      'Qual laudo do talhão Talhão 01 você quer usar?\n\n1. laudo-cerrado-2-camadas.pdf, lido em 27/08/2026 às 10h09\n2. laudo-cerrado-2-camadas.pdf, lido em 27/08/2026 às 10h09\n3. laudo-real-laboratorio.pdf, lido em 27/08/2026\n\nToque numa opção ou responda com o número.',
  },
  {
    event: 'choices',
    items: [
      { label: '1. laudo-cerrado-2-camadas.pdf, lido em 27/08/2026 às 10h09', value: '1' },
      { label: '2. laudo-cerrado-2-camadas.pdf, lido em 27/08/2026 às 10h09', value: '2' },
      { label: '3. laudo-real-laboratorio.pdf, lido em 27/08/2026', value: '3' },
    ],
  },
]

async function abrirComPergunta(page: Page, largura: number, mensagens: string[]) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    if (new URL(req.url()).pathname.endsWith('/ai/stream')) {
      mensagens.push((req.postDataJSON() as { message: string }).message)
      const corpo = (ROTULO_FOTO === 'antes' ? PERGUNTA_DE_HOJE : PERGUNTA_DO_LAUDO).map((e) => `data: ${JSON.stringify(e)}\n\n`).join('')
      return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'text/event-stream' }, body: corpo })
    }
    return route.fulfill({
      status: 200,
      headers: { ...CORS, 'content-type': 'application/json' },
      json: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    })
  })
  await page.addInitScript((token) => {
    sessionStorage.setItem('safraLogic_access_token', token)
    sessionStorage.setItem('safraLogic_refresh_token', 'refresh-de-teste')
  }, tokenDeTeste())
  await page.goto('/produtores')
  await esperarTelaPronta(page)
  await page
    .getByRole(largura >= 1024 ? 'complementary' : 'banner')
    .getByRole('button', { name: 'Assistente', exact: true })
    .click()
  await page.getByLabel('Mensagem para o assistente').fill('calcule a calagem do Talhão 01')
  await page.getByRole('button', { name: 'Enviar' }).click()
}

async function foto(page: Page, nome: string, largura: number) {
  if (!PASTA_PRINTS || ![390, 1440].includes(largura)) return
  await esperarFimDasAnimacoes(page)
  await page.screenshot({ path: `${PASTA_PRINTS}/${ROTULO_FOTO}-${nome}-${largura}.png` })
}

test('pergunta de escolha: uma caixa com a pergunta, as opções e o rodapé, sem Copiar nem Gerar de novo', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const mensagens: string[] = []
  await abrirComPergunta(page, largura, mensagens)
  if (ROTULO_FOTO === 'antes') {
    // Só a foto do que está no ar hoje, para o antes e depois.
    await expect(page.getByText('Ou responda com o número.', { exact: true })).toBeVisible()
    await foto(page, 'escolhas-caixa', largura)
    return
  }

  const grupo = page.getByRole('group', { name: 'Qual laudo do talhão Talhão 01 você quer usar?' }).first()
  await expect(grupo.getByRole('button')).toHaveCount(3)
  await expect(grupo.getByText('Lido em 27/08/2026, 10h09')).toHaveCount(2)
  await expect(grupo.getByText('Ou responda com o número.')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Ações da resposta' })).toHaveCount(0)

  // A pergunta, as linhas e o rodapé moram na mesma caixa.
  const dentro = await grupo.evaluate((caixa) => {
    const c = caixa.getBoundingClientRect()
    return Array.from(caixa.children).every((filho) => {
      const r = filho.getBoundingClientRect()
      return r.left >= c.left - 0.5 && r.right <= c.right + 0.5 && r.bottom <= c.bottom + 0.5
    })
  })
  expect(dentro).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
  const problemas = await inspecionar(page)
  expect(JSON.stringify(problemas)).not.toMatch(/fora da tela|cortado/i)
  for (const caixa of await Promise.all((await grupo.getByRole('button').all()).map((b) => b.boundingBox()))) {
    expect(caixa!.height).toBeGreaterThanOrEqual(44)
  }
  await foto(page, 'escolhas-caixa', largura)

  await grupo.getByRole('button').nth(1).click()
  await expect.poll(() => mensagens.at(-1)).toBe('Usar o laudo "laudo-cerrado-2-camadas.pdf" (2º da lista)')
  await expect(grupo.getByText('Ou responda com o número.')).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Ações da resposta' })).toHaveCount(0)
})
