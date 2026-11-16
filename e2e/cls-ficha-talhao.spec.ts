import { expect, test, type Page } from '@playwright/test'
import { safra, simularTalhao, type OperacaoSimulada } from './apiSimulada'

/*
 * CLS da ficha do talhão (Carlos, 16/11/2026): o resumo e a caixa das abas chegavam um de cada
 * vez e empurravam um ao outro (0,30 a 1440 px, 0,02 a 390 px). A meta é a do Core Web Vitals,
 * 0,1, nas 9 larguras do método, com a API simulada em duas situações: sem latência (o carregando
 * quase não aparece) e com 300 ms por resposta (cada consulta chega num quadro diferente).
 */
const LIMITE = 0.1

const iso = (dias: number) => {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}

const OPERACOES: OperacaoSimulada[] = [
  {
    id: 1,
    fieldId: 100,
    cycleId: '3',
    type: 'PLANTING',
    status: 'COMPLETED',
    date: iso(-60),
    time: '07:00:00',
  },
  {
    id: 2,
    fieldId: 100,
    cycleId: '3',
    type: 'SPRAYING',
    status: 'PENDING',
    date: iso(-9),
    time: '08:00:00',
  },
  {
    id: 3,
    fieldId: 100,
    cycleId: '3',
    type: 'FERTILIZING',
    status: 'PENDING',
    date: iso(-2),
    time: '08:00:00',
  },
  {
    id: 4,
    fieldId: 100,
    cycleId: '3',
    type: 'SPRAYING',
    status: 'PENDING',
    date: iso(12),
    time: '08:00:00',
  },
]

async function observarDeslocamentos(page: Page) {
  await page.addInitScript(() => {
    const lista: { valor: number; fonte: string }[] = []
    ;(window as unknown as { __deslocamentos: typeof lista }).__deslocamentos = lista
    new PerformanceObserver((entradas) => {
      for (const e of entradas.getEntries() as unknown as {
        value: number
        hadRecentInput: boolean
        sources?: { node: Element | null }[]
      }[]) {
        if (e.hadRecentInput) continue
        const no = e.sources?.[0]?.node
        lista.push({
          valor: e.value,
          fonte: no
            ? `${no.tagName.toLowerCase()} ${(no.getAttribute('aria-label') ?? no.textContent ?? '').slice(0, 30)}`
            : '?',
        })
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
}

for (const [situacao, atrasoMs, operacoes] of [
  ['sem latência, com operações', 0, OPERACOES],
  ['latência de 300 ms, com operações', 300, OPERACOES],
  ['latência de 300 ms, sem operações (Em dia)', 300, []],
] as const) {
  test(`ficha do talhão não se desloca (${situacao})`, async ({ page }) => {
    await observarDeslocamentos(page)
    await simularTalhao(page, [safra(3, 'Safra Soja 2026/27', 'ACTIVE')], {
      atrasoMs,
      operacoes: [...operacoes],
    })
    await page.goto('/talhoes/100')
    // A ficha pronta: o resumo com os dados e a aba aberta, depois das três consultas.
    await expect(page.getByRole('heading', { name: 'Talhão 12', level: 1 })).toBeVisible()
    await expect(page.getByText('Linha da safra')).toBeVisible()
    await page.waitForLoadState('networkidle')
    // Os deslocamentos são publicados com atraso de um quadro ou dois.
    await page.waitForTimeout(1_500)
    const lista = await page.evaluate(
      () =>
        (window as unknown as { __deslocamentos: { valor: number; fonte: string }[] })
          .__deslocamentos,
    )
    const cls = lista.reduce((soma, d) => soma + d.valor, 0)
    expect(cls, `CLS ${cls.toFixed(4)}: ${JSON.stringify(lista)}`).toBeLessThanOrEqual(
      LIMITE,
    )
  })
}
