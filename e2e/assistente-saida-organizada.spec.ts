import { expect, test, type Page, type Route } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { esperarFimDasAnimacoes, esperarTelaPronta } from './inspecao'

/*
 * Saída organizada do assistente (resumo, títulos, tabela numérica, código, aviso, fontes e a barra
 * de ações) nas 9 larguras. Sem modo demo e sem senha: sessão com token falso e API interceptada.
 */

const PASTA_PRINTS = process.env.PASTA_PRINTS

const RESPOSTA = `Soja do talhão Norte rendeu **62 sc/ha**, acima da meta de 58 sc/ha.

## Produtividade por cultura

| Cultura | Área | Produtividade | Receita | Safra |
|---|---|---|---|---|
| Soja | 1.234,5 ha | 62 sc/ha | R$ 3.400.000,00 | 2025/26 |
| Milho segunda safra com nome bem comprido para forçar rolagem | 120 ha | 2,5 t/ha | R$ 98.000,00 | 2025/26 |
| Trigo | 80 ha | 12 % | R$ 12.500,00 | 2025/26 |

## Como conferir

\`\`\`sql
SELECT cultura, SUM(area_ha) AS area_total_em_hectares_da_fazenda_inteira FROM talhoes GROUP BY cultura ORDER BY 2 DESC;
\`\`\`

> Confira a carência do produto antes de aplicar.

## Fontes e Referências

- [Embrapa Soja](https://www.embrapa.br/soja)
- [Conab, acompanhamento da safra de grãos](https://www.conab.gov.br/info-agro/safras)
`

function base64url(objeto: unknown) {
  return Buffer.from(JSON.stringify(objeto)).toString('base64url')
}

const TOKEN = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({
  name: 'Ana Souza',
  email: 'ana@exemplo.test',
  preferred_username: 'ana',
  sub: 'teste-1',
  exp: Math.floor(Date.now() / 1000) + 86_400,
  realm_access: { roles: ['AGRONOMO'] },
})}.x`

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
}

async function interceptarApi(page: Page, perguntas: string[]) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    if (url.pathname.endsWith('/ai/stream')) {
      perguntas.push((req.postDataJSON() as { message: string }).message)
      return route.fulfill({
        status: 200,
        headers: { ...CORS, 'content-type': 'text/event-stream' },
        body: `data: ${JSON.stringify({ delta: RESPOSTA })}\n\n`,
      })
    }
    return route.fulfill({
      status: 200,
      headers: { ...CORS, 'content-type': 'application/json' },
      json: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    })
  })
}

async function perguntar(page: Page, largura: number, perguntas: string[]) {
  await interceptarApi(page, perguntas)
  await page.addInitScript((token) => {
    sessionStorage.setItem('safraLogic_access_token', token)
    sessionStorage.setItem('safraLogic_refresh_token', 'refresh-de-teste')
  }, TOKEN)
  await page.goto('/produtores')
  await esperarTelaPronta(page)
  await page
    .getByRole(largura >= 1024 ? 'complementary' : 'banner')
    .getByRole('button', { name: 'Assistente', exact: true })
    .click()
  await page.getByLabel('Mensagem para o assistente').fill('Como foi a produtividade da safra?')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByRole('group', { name: 'Ações da resposta' })).toBeVisible()
  await esperarFimDasAnimacoes(page)
}

test('a resposta sai organizada, sem estouro, com ações e fontes em chips', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const perguntas: string[] = []
  await perguntar(page, largura, perguntas)

  const log = page.getByRole('log')
  await expect(log.getByRole('heading', { level: 2, name: 'Produtividade por cultura' })).toBeVisible()
  await expect(log.getByRole('columnheader', { name: 'Área' })).toHaveCSS('text-align', 'right')
  await expect(log.getByRole('cell', { name: '1.234,5 ha' })).toHaveCSS('text-align', 'right')
  await expect(log.getByRole('link', { name: /Embrapa Soja/ })).toBeVisible()
  await expect(log.getByRole('note')).toBeVisible()

  // Estilo: o que os testes unitários (sem CSS) não enxergam.
  const estilo = await page.evaluate(() => {
    const css = (el: Element | null) => getComputedStyle(el!)
    const corpo = document.querySelector('[role="log"] p')
    const resposta = document.querySelector('[role="log"] [role="group"]')!.parentElement!
    const pessoa = [...document.querySelectorAll('[role="log"] > div')].find((d) => d.textContent?.includes('Como foi a produtividade'))!
    const caixa = document.querySelector('[role="log"]')!.getBoundingClientRect()
    return {
      h2MaiorQueCorpo: parseFloat(css(document.querySelector('[role="log"] h2')).fontSize) > parseFloat(css(corpo).fontSize) + 2,
      cabecalhoPreso: css(document.querySelector('[role="log"] th')).position,
      algarismosFixos: css(document.querySelector('[role="log"] table')).fontVariantNumeric,
      avisoSemItalico: css(document.querySelector('[role="note"]')).fontStyle,
      respostaSemFundo: css(resposta).backgroundColor,
      respostaNaColuna: resposta.getBoundingClientRect().width >= caixa.width * 0.85,
      pessoaNaDireita: pessoa.getBoundingClientRect().right >= caixa.right - 32,
    }
  })
  expect(estilo).toMatchObject({
    h2MaiorQueCorpo: true,
    cabecalhoPreso: 'sticky',
    avisoSemItalico: 'normal',
    respostaSemFundo: 'rgba(0, 0, 0, 0)',
    respostaNaColuna: true,
    pessoaNaDireita: true,
  })
  expect(estilo.algarismosFixos).toContain('tabular-nums')

  const medidas = await page.evaluate(() => {
    const caixa = document.querySelector('[role="log"]')!.getBoundingClientRect()
    const tabela = document.querySelector('[role="region"][aria-label="Tabela"]')!.getBoundingClientRect()
    const codigo = document.querySelector('figure')!.getBoundingClientRect()
    return {
      rolagemX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      tabelaDentro: tabela.left >= caixa.left - 1 && tabela.right <= caixa.right + 1,
      codigoDentro: codigo.left >= caixa.left - 1 && codigo.right <= caixa.right + 1,
    }
  })
  expect(medidas).toEqual({ rolagemX: false, tabelaDentro: true, codigoDentro: true })

  if (largura < 1024) {
    for (const nome of ['Copiar resposta', 'Gerar de novo', 'Copiar código']) {
      const caixa = (await log.getByRole('button', { name: nome }).boundingBox())!
      expect(caixa.height).toBeGreaterThanOrEqual(44)
    }
  }

  const { violations } = await new AxeBuilder({ page })
    .include('[role="log"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])

  if (PASTA_PRINTS && [390, 1440].includes(largura)) {
    await page.screenshot({ path: `${PASTA_PRINTS}/saida-organizada-${largura}.png` })
  }
})

test('Gerar de novo reenvia a mesma pergunta e deixa uma resposta só', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const perguntas: string[] = []
  await perguntar(page, largura, perguntas)

  await page.getByRole('button', { name: 'Gerar de novo' }).click()
  await expect(page.getByRole('group', { name: 'Ações da resposta' })).toBeVisible()

  expect(perguntas).toEqual(['Como foi a produtividade da safra?', 'Como foi a produtividade da safra?'])
  await expect(page.getByRole('log').getByText('Como foi a produtividade da safra?')).toHaveCount(1)
  await expect(page.getByRole('heading', { level: 2, name: 'Produtividade por cultura' })).toHaveCount(1)
})
