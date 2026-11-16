import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { safra, simularTalhao } from './apiSimulada'
import { abrir, fotografarLinha, problemasDaTela } from './linhaApoio'
import { medirLinhas } from './medidas'

// A ação de colheita da página, seja qual for o bloco que a mostre: o nome diz o caso.
const acaoDeColheita = (page: Page) =>
  page.getByRole('button', { name: /^(Lançar|Corrigir) colheita$/ })

test.describe('safras: linha em exibição e ação de colheita', () => {
  test('safras: a linha em exibição fecha com as vizinhas (e a encerrada não tem botão de colheita)', async ({
    page,
  }, info) => {
    await simularTalhao(page, [
      safra(3, 'Safra Soja 2026/27', 'ACTIVE'),
      safra(2, 'Safra Milho 2025/26', 'COMPLETED'),
      safra(
        1,
        'Safra Soja de sequeiro, segunda época, Fazenda Santa Luzia do Norte 2024/25',
        'COMPLETED',
      ),
    ])
    await abrir(page, '/talhoes/100?aba=safras')
    // A suíte de responsividade: sem rolagem lateral, nada além da borda, alvos de 44 px abaixo de 1024.
    expect(await problemasDaTela(page)).toEqual([])
    await page.locator('tbody tr').first().hover()
    await fotografarLinha(page, 'safras', info)
    const m = await medirLinhas(page)
    expect(m.atuais).toBe(1)
    expect(m.falhas).toEqual([])
    // Exatamente uma ação de colheita na página (safra ativa, sem colheita lançada), com o nome certo,
    // e nunca dentro de uma linha da tabela. Não depende de onde o resultado a coloca.
    await expect(acaoDeColheita(page)).toHaveCount(1)
    await expect(acaoDeColheita(page)).toHaveText('Lançar colheita')
    await expect(
      page.locator('tbody tr').getByRole('button', { name: /colheita/i }),
    ).toHaveCount(0)
    expect((await medirLinhas(page)).falhas).toEqual([])
  })

  test('safras: sem data de fim não repete o status', async ({ page }) => {
    await simularTalhao(page, [safra(3, 'Safra Soja 2026/27', 'ACTIVE')])
    await abrir(page, '/talhoes/100?aba=safras')
    await expect(page.getByText('Em andamento', { exact: true })).toHaveCount(1)
    await expect(page.locator('tbody tr').first()).toHaveAttribute('aria-current', 'true')
  })

  test('safra encerrada em exibição: só leitura, sem botão de colheita', async ({
    page,
  }) => {
    await simularTalhao(page, [safra(2, 'Safra Milho 2025/26', 'COMPLETED')])
    await abrir(page, '/talhoes/100?aba=safras')
    // Encerrada: nada de colheita na linha, e no máximo uma ação na página.
    await expect(
      page.locator('tbody tr').getByRole('button', { name: /colheita/i }),
    ).toHaveCount(0)
    expect(await acaoDeColheita(page).count()).toBeLessThanOrEqual(1)
    expect((await medirLinhas(page)).falhas).toEqual([])
  })

  test('safra ativa com colheita lançada: uma única ação, "Corrigir colheita"', async ({
    page,
  }) => {
    await simularTalhao(page, [
      // Sacas e preço lançados: sem pendência de colheita, a ação que sobra é a correção.
      safra(3, 'Safra Soja 2026/27', 'ACTIVE', { harvestedBags: 9000, salePricePerBag: 120 }),
      safra(2, 'Safra Milho 2025/26', 'COMPLETED'),
    ])
    await abrir(page, '/talhoes/100?aba=safras')
    await expect(acaoDeColheita(page)).toHaveCount(1)
    await expect(acaoDeColheita(page)).toHaveText('Corrigir colheita')
    await expect(
      page.locator('tbody tr').getByRole('button', { name: /colheita/i }),
    ).toHaveCount(0)
  })

  test('safras: 15 safras, primeira página fecha', async ({ page }) => {
    const todas = [safra(20, 'Safra Soja 2026/27', 'ACTIVE')]
    for (let i = 1; i < 15; i++)
      todas.push(safra(i, `Safra Milho ${2010 + i}/${11 + i}`, 'COMPLETED'))
    await simularTalhao(page, todas)
    await abrir(page, '/talhoes/100?aba=safras')
    const m = await medirLinhas(page)
    expect(m.linhas).toBeGreaterThanOrEqual(10)
    expect(m.falhas).toEqual([])
  })

  test('safras: contraste AA do fundo da linha em exibição (axe)', async ({ page }) => {
    await simularTalhao(page, [
      safra(3, 'Safra Soja 2026/27', 'ACTIVE'),
      safra(2, 'Safra Milho 2025/26', 'COMPLETED'),
    ])
    await abrir(page, '/talhoes/100?aba=safras')
    const { violations } = await new AxeBuilder({ page })
      .include('table')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
  })
})
