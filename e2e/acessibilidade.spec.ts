import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { esperarTelaPronta } from './inspecao'
import { prepararSessao } from './sessao'
import { CELULAR, COMPUTADOR, PENDENTES_AA, TELAS } from './telas'

/** AA em uma largura de celular e uma de computador basta: as regras do axe não dependem da largura. */
const LARGURAS_AXE = [CELULAR, COMPUTADOR]

for (const tela of TELAS) {
  test(`AA ${tela.nome}`, async ({ page }, info) => {
    const largura = info.project.use.viewport?.width ?? 0
    test.skip(!LARGURAS_AXE.includes(largura), `AA roda só em ${CELULAR} e ${COMPUTADOR}`)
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
        // Onde corrigir: seletor e a medida do axe (ex.: "contraste 3,2 (esperado 4,5)").
        alvos: v.nodes.map((n) => `${n.target.join(' ')} — ${n.any[0]?.message ?? ''}`),
      }))

    await info.attach('axe', {
      body: JSON.stringify(graves),
      contentType: 'application/json',
    })
    expect(graves).toEqual([])
  })
}
