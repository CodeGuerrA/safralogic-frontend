import { expect, test } from '@playwright/test'
import { safra, simularTalhao } from './apiSimulada'
import { abrir, fotografarLinha, problemasDaTela } from './linhaApoio'
import { medirLinhas } from './medidas'

test.describe('linha de tabela: fundo, filete e ação alinhados', () => {
  for (const [nome, rota] of [
    ['talhões', '/talhoes'],
    ['fazendas', '/fazendas'],
    ['produtores', '/produtores'],
  ] as const) {
    test(`${nome}: linhas e botões de ação alinhados`, async ({ page }, info) => {
      await simularTalhao(page, [safra(3, 'Safra Soja 2026/27', 'ACTIVE')])
      await abrir(page, rota)
      await page.locator('tbody tr').first().hover()
      await fotografarLinha(page, nome, info)
      const m = await medirLinhas(page)
      expect(m.linhas).toBeGreaterThan(0)
      expect(m.botoes).toBeGreaterThan(0)
      expect(m.falhas).toEqual([])
      expect(await problemasDaTela(page)).toEqual([])
    })
  }
})
