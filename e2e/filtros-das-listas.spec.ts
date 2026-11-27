import { expect, test, type Page } from '@playwright/test'
import { safra, simularTalhao, type OperacaoSimulada } from './apiSimulada'
import { auditarLayout } from './support/layout'
import { abrir, fotografarLinha, problemasDaTela } from './linhaApoio'

/*
 * Filtros das listas do talhão (operações, visitas, laudos e safras), nas 9 larguras, com a API
 * simulada por interceptação de rede (sem o modo demo). Cada aba abre com dois filtros ativos para a
 * suíte medir as fichas removíveis e o "Limpar filtros" (que só aparece com 2 ou mais).
 */

const operacoes: OperacaoSimulada[] = [
  ['PLANTING', 'COMPLETED', '2026-09-20'],
  ['SPRAYING', 'COMPLETED', '2026-10-05'],
  ['SPRAYING', 'PENDING', '2026-12-02'],
  ['FERTILIZING', 'COMPLETED', '2026-10-18'],
  ['SPRAYING', 'COMPLETED', '2026-11-02'],
  ['HARVESTING', 'PENDING', '2027-03-10'],
].map(([type, status, date], i) => ({
  id: i + 1,
  fieldId: 100,
  cycleId: null,
  type: type as OperacaoSimulada['type'],
  status: status as OperacaoSimulada['status'],
  date: date!,
  time: '07:30:00',
}))

const laudo = (id: number, extractionStatus: string, createdAt: string) => ({
  id,
  fieldId: 100,
  fileName: `laudo-${id}-laboratorio-solo-fazenda-boa-vista.pdf`,
  objectKey: `k${id}`,
  extractionStatus,
  createdAt,
})
const laudos = [
  laudo(1, 'EXTRACTED', '2026-10-02T10:00:00'),
  laudo(2, 'REVIEWED', '2026-09-12T10:00:00'),
  laudo(3, 'REVIEWED', '2025-08-20T10:00:00'),
  laudo(4, 'FAILED', '2026-11-01T10:00:00'),
]

const visita = (id: number, status: string, date: string) => ({
  id,
  fieldId: 100,
  cycleId: null,
  title: `Visita de acompanhamento ${id}`,
  date,
  horaInicio: '08:00:00',
  status,
  diagnosticItems: [],
  fotos: [],
  createdAt: `${date}T08:00:00`,
  updatedAt: `${date}T08:00:00`,
})
const visitas = [
  visita(1, 'FINALIZED', '2026-10-10'),
  visita(2, 'FINALIZED', '2026-11-03'),
  visita(3, 'OPEN', '2026-11-20'),
  visita(4, 'FINALIZED', '2025-09-01'),
]

async function prepararApi(page: Page) {
  await simularTalhao(
    page,
    [
      safra(3, 'Safra Soja 2026/27', 'ACTIVE', { startDate: '2025-01-01' }),
      safra(2, 'Safra Milho 2025/26', 'COMPLETED', { culture: 'Milho' }),
      safra(1, 'Safra Soja 2024/25', 'COMPLETED'),
    ],
    { operacoes },
  )
  // Rotas registradas depois valem primeiro: a lista de laudos e a de visitas do talhão.
  await page.route('**/api/v1/fields/100/soil-analyses', (rota) =>
    rota.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(laudos),
    }),
  )
  await page.route('**/api/v1/fields/100/visits**', (rota) =>
    rota.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        content: visitas,
        page: { number: 0, size: 100, totalElements: visitas.length, totalPages: 1 },
      }),
    }),
  )
}

const ABAS = [
  {
    nome: 'operacoes',
    rota: '/talhoes/100?aba=operacoes&sem-tipo=SPRAYING&sem-situacao=finalizada',
    fichas: ['Tipo: Pulverização', 'Situação: Finalizada'],
    total: 'Mostrando 2 de 6 operações',
  },
  {
    nome: 'visitas',
    rota: '/talhoes/100?aba=visitas&vis-situacao=FINALIZED&vis-periodo=ano',
    fichas: ['Situação: Finalizada'],
    total: /^Mostrando \d de 4 visitas$/,
  },
  {
    nome: 'laudos',
    rota: '/talhoes/100?aba=laudos&laudo-situacao=REVIEWED&laudo-ano=2026',
    fichas: ['Situação: Revisada', 'Ano: 2026'],
    total: 'Mostrando 1 de 4 laudos',
  },
  {
    nome: 'safras',
    rota: '/talhoes/100?aba=safras&safra-cultura=Soja&safra-situacao=COMPLETED',
    fichas: ['Cultura: Soja', 'Situação: Encerrada'],
    total: 'Mostrando 1 de 3 safras',
  },
]

for (const aba of ABAS) {
  test(`filtros de ${aba.nome}: fichas, limpar, contagem e medidas`, async ({
    page,
  }, info) => {
    await prepararApi(page)
    await abrir(page, aba.rota)

    const fichas = page.getByRole('list', { name: 'Filtros ativos' })
    for (const ficha of aba.fichas) {
      await expect(
        fichas.getByRole('button', { name: `Remover filtro ${ficha}` }).first(),
      ).toBeVisible()
    }
    const regiao = page.getByRole('status').filter({ hasText: /Mostrando/ })
    await expect(regiao.first()).toHaveText(aba.total)
    await expect(regiao.first()).toHaveAttribute('aria-live', 'polite')

    // "Limpar filtros" (com borda e fundo) só com 2 ou mais fichas.
    const limpar = page.getByRole('button', { name: 'Limpar filtros', exact: true })
    if (aba.fichas.length >= 2) {
      await expect(limpar.first()).toBeVisible()
      const caixa = await limpar.first().evaluate((el) => {
        const e = getComputedStyle(el)
        return {
          borda: e.borderTopWidth,
          fundo: e.backgroundColor,
          raio: e.borderTopLeftRadius,
        }
      })
      expect(caixa.borda).not.toBe('0px')
      expect(caixa.fundo).not.toBe('rgba(0, 0, 0, 0)')
    }

    // Régua da suíte de responsividade: sem rolagem lateral, nada além da borda, alvos de 44 px abaixo de 1024.
    expect(await problemasDaTela(page)).toEqual([])
    expect(await auditarLayout(page), 'alinhamento').toEqual([])
    // O texto da busca cabe inteiro no campo, sem reticências (em 320 e 390 era o que cortava).
    const busca = await page
      .getByRole('searchbox')
      .first()
      .evaluate((el: HTMLInputElement) => {
        const e = getComputedStyle(el)
        const c = document.createElement('canvas').getContext('2d')!
        c.font = `${e.fontStyle} ${e.fontWeight} ${e.fontSize} ${e.fontFamily}`
        return {
          texto: el.placeholder,
          largura: Math.ceil(c.measureText(el.placeholder).width),
          util: Math.floor(
            el.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight),
          ),
        }
      })
    expect(
      busca.largura,
      `"${busca.texto}" tem ${busca.largura} px e o campo ${busca.util} px`,
    ).toBeLessThanOrEqual(busca.util)
    // A foto mostra a lista com a barra de filtros, não o topo da ficha.
    await page
      .getByRole('searchbox')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await fotografarLinha(page, `filtros-${aba.nome}`, info)
  })
}

test('a ficha não é pílula e tira só o seu filtro; a URL guarda o resto', async ({
  page,
}) => {
  await prepararApi(page)
  await abrir(page, ABAS[0]!.rota)
  const ficha = page.getByRole('button', { name: 'Remover filtro Tipo: Pulverização' })
  const raio = await ficha.evaluate((el) => ({
    r: parseFloat(getComputedStyle(el).borderTopLeftRadius),
    h: el.getBoundingClientRect().height,
  }))
  expect(raio.r).toBeLessThan(raio.h / 2)
  await ficha.click()
  await expect(page).toHaveURL(/sem-situacao=finalizada/)
  await expect(page).not.toHaveURL(/sem-tipo=/)
  // Um filtro só: sem "Limpar filtros".
  await expect(
    page.getByRole('button', { name: 'Limpar filtros', exact: true }),
  ).toHaveCount(0)
})

test('a busca espera 300 ms e o vazio com filtro oferece limpar', async ({ page }) => {
  await prepararApi(page)
  await abrir(page, ABAS[0]!.rota)
  const busca = page.getByRole('searchbox').first()
  await busca.fill('zzzz')
  // Antes dos 300 ms a URL ainda não tem a busca.
  await expect(page).not.toHaveURL(/sem-q=/)
  await expect(page).toHaveURL(/sem-q=zzzz/, { timeout: 2_000 })
  await expect(page.getByText('Nenhuma operação com esses filtros')).toBeVisible()
  await page.getByRole('button', { name: 'Limpar filtros', exact: true }).last().click()
  await expect(page).not.toHaveURL(/sem-(tipo|situacao|q)=/)
  await expect(page.locator('tbody tr')).toHaveCount(6)
})

test('a ordem do foco na faixa segue a ordem visual, e a busca tem 16 px abaixo de 1024', async ({
  page,
}, info) => {
  await prepararApi(page)
  await abrir(page, ABAS[0]!.rota)
  const largura = info.project.use.viewport?.width ?? 0
  const busca = page.getByRole('searchbox').first()
  if (largura < 1024) {
    // O Safari do iPhone dá zoom ao focar campo com menos de 16 px (frontend-accessibility.md, item 14).
    const fonte = await busca.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(fonte).toBeGreaterThanOrEqual(16)
  }

  // Item 13: do campo de busca até "Limpar filtros", o Tab nunca volta nem pula para cima na leitura.
  await busca.focus()
  const passos: { nome: string; esq: number; meio: number; alt: number }[] = []
  for (let i = 0; i < 16; i++) {
    passos.push(
      await page.evaluate(() => {
        const e = document.activeElement as HTMLElement
        const r = e.getBoundingClientRect()
        const nome = (e.getAttribute('aria-label') ?? e.textContent ?? '')
          .trim()
          .slice(0, 40)
        return { nome, esq: r.left, meio: r.top + r.height / 2, alt: r.height }
      }),
    )
    if (passos.at(-1)!.nome === 'Limpar filtros') break
    await page.keyboard.press('Tab')
  }
  expect(passos.at(-1)!.nome, 'o Tab chega ao "Limpar filtros"').toBe('Limpar filtros')
  for (let i = 1; i < passos.length; i++) {
    const a = passos[i - 1]!
    const b = passos[i]!
    const mesmaLinha = Math.abs(a.meio - b.meio) < Math.min(a.alt, b.alt) / 2
    const seguePara = mesmaLinha ? b.esq >= a.esq - 1 : b.meio > a.meio
    expect(seguePara, `${a.nome} → ${b.nome}: o foco foi contra a ordem visual`).toBe(
      true,
    )
  }
})
