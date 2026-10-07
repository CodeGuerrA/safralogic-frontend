import { test } from '@playwright/test'
import { esperarTelaPronta, fotografar } from './inspecao'
import { prepararSessao } from './sessao'
import { CELULAR, COMPUTADOR, TELAS } from './telas'

/*
 * Prints de antes e depois do redesenho (UI-04), por tela, em celular e computador.
 * Só roda com PRINTS_DIR: `PRINTS_DIR=docs/redesenho/telas/antes npx playwright test
 * e2e/prints.spec.ts --project=w390 --project=w1366`. TELA filtra uma tela só.
 */
const DIR = process.env.PRINTS_DIR

test.skip(
  ({ viewport }) => !DIR || ![CELULAR, COMPUTADOR].includes(viewport?.width ?? 0),
  'só com PRINTS_DIR, em celular e computador',
)

for (const tela of TELAS.filter(
  (t) => !process.env.TELA || t.nome === process.env.TELA,
)) {
  test(`print ${tela.nome}`, async ({ page }, info) => {
    await prepararSessao(page, tela)
    await page.goto(tela.rota)
    await esperarTelaPronta(page)
    await fotografar(page, `${DIR}/${tela.nome}-${info.project.use.viewport!.width}.jpg`)
  })
}
