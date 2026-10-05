import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { esperarTelaPronta } from './inspecao'
import { prepararSessao } from './sessao'
import { PENDENTES_AA, TELAS } from './telas'

/** AA em uma largura de celular e uma de computador basta: as regras do axe não dependem da largura. */
const LARGURAS_AXE = [390, 1440]

for (const tela of TELAS) {
  test(`AA ${tela.nome}`, async ({ page }, info) => {
    const largura = info.project.use.viewport?.width ?? 0
    test.skip(!LARGURAS_AXE.includes(largura), 'AA roda só em 390 e 1440')
    test.fixme(
      PENDENTES_AA.includes(tela.nome),
      'contraste conhecido no relatório "antes"',
    )

    await prepararSessao(page, tela)
    await page.goto(tela.rota)
    await esperarTelaPronta(page)

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    const graves = violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => ({
        regra: v.id,
        impacto: v.impact,
        ajuda: v.help,
        ocorrencias: v.nodes.length,
      }))

    await info.attach('axe', {
      body: JSON.stringify(graves),
      contentType: 'application/json',
    })
    expect(graves).toEqual([])
  })
}
