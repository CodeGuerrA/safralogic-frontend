import { expect, test } from '@playwright/test'
import { esperarTelaPronta } from './inspecao'
import { prepararSessao } from './sessao'

/*
 * O texto do campo de busca cabe inteiro, sem reticências, em 320 e 390 px (Carlos, 27/11/2026:
 * "…fazenda ou cul…" cortado). Mede o texto do placeholder com o mesmo tipo de letra do campo
 * contra a largura útil dele (sem o recuo do ícone e o padding).
 */
const ROTAS = [
  '/produtores',
  '/fazendas',
  '/talhoes',
  '/biblioteca',
  '/relatorios',
  '/talhoes/100',
]

test.skip(
  ({ viewport }) => ![320, 390].includes(viewport?.width ?? 0),
  'só celulares estreitos',
)

for (const rota of ROTAS) {
  test(`placeholder da busca cabe em ${rota}`, async ({ page }) => {
    await prepararSessao(page, { nome: 'busca', rota })
    await page.goto(rota)
    await esperarTelaPronta(page)
    const medidas = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLInputElement>('input[type=search]')]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => {
          const e = getComputedStyle(el)
          const c = document.createElement('canvas').getContext('2d')!
          c.font = `${e.fontStyle} ${e.fontWeight} ${e.fontSize} ${e.fontFamily}`
          const util =
            el.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight)
          return {
            texto: el.placeholder,
            texto_px: Math.ceil(c.measureText(el.placeholder).width),
            util: Math.floor(util),
          }
        }),
    )
    for (const m of medidas)
      expect(
        m.texto_px,
        `"${m.texto}" tem ${m.texto_px} px e o campo ${m.util} px`,
      ).toBeLessThanOrEqual(m.util)
  })
}
