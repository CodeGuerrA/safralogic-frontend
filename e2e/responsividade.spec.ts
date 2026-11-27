import { expect, test } from '@playwright/test'
import { esperarTelaPronta, fotografar, inspecionar } from './inspecao'
import { auditarLayout } from './support/layout'
import { prepararSessao } from './sessao'
import { PENDENTES, TELAS } from './telas'

for (const tela of TELAS) {
  test(tela.nome, async ({ page }, info) => {
    const largura = info.project.use.viewport?.width ?? 0
    test.fixme(
      PENDENTES[tela.nome]?.includes(largura) ?? false,
      'falha conhecida, com o motivo em PENDENTES (e2e/telas.ts)',
    )

    await prepararSessao(page, tela)
    await page.goto(tela.rota)
    await esperarTelaPronta(page)
    await expect(page, 'a tela redirecionou').toHaveURL(
      new RegExp(`${tela.rota.replaceAll('?', String.raw`\?`)}$`),
    )

    const resultado = await inspecionar(page)
    await info.attach('inspecao', {
      body: JSON.stringify(resultado),
      contentType: 'application/json',
    })

    // Régua de alinhamento: altura única por faixa, ações iguais, recuo da caixa (e2e/support/layout.ts).
    const layout = await auditarLayout(page)
    await info.attach('layout', {
      body: JSON.stringify(layout),
      contentType: 'application/json',
    })

    const print = info.outputPath(`${tela.nome}-${largura}.jpg`)
    await fotografar(page, print)
    await info.attach('print', { path: print, contentType: 'image/jpeg' })

    expect(resultado.problemas).toEqual([])
    expect(layout, 'alinhamento (e2e/support/layout.ts)').toEqual([])
  })
}
