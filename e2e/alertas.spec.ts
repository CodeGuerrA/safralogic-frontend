import { expect, test, type Locator, type Page } from '@playwright/test'
import { alertaDaApi, alertasMisturados, prepararPainelDeAlertas } from './alertasFixture'
import { esperarTelaPronta, fotografar, inspecionar } from './inspecao'

/** Abre o painel do sino: na barra do topo abaixo de 1024 px, na lateral a partir dela. */
async function abrirPainel(page: Page) {
  await page.goto('/dashboard')
  await page
    .getByRole('button', { name: /^Alertas/ })
    .and(page.locator(':visible'))
    .first()
    .click()
  const painel = page.getByRole('dialog')
  await expect(painel.getByRole('heading', { name: 'Alertas' })).toBeVisible()
  await expect(painel.getByText('Carregando alertas')).toHaveCount(0)
  await esperarTelaPronta(page)
  return painel
}

async function conferir(
  page: Page,
  nome: string,
  info: import('@playwright/test').TestInfo,
) {
  const resultado = await inspecionar(page)
  await info.attach('inspecao', {
    body: JSON.stringify(resultado),
    contentType: 'application/json',
  })
  const largura = info.project.use.viewport?.width ?? 0
  const print = info.outputPath(`${nome}-${largura}.jpg`)
  await fotografar(page, print)
  await info.attach('print', { path: print, contentType: 'image/jpeg' })
  expect(resultado.problemas).toEqual([])
}

/**
 * Linhas do texto de um elemento, como o navegador as quebrou. Serve para pegar a palavra de 1 a 2
 * caracteres sozinha na última linha ("e mais 4" virando "4" órfão), que o teste de sobreposição não vê.
 */
async function linhasDoTexto(elemento: Locator): Promise<string[]> {
  return elemento.evaluate((el) => {
    const palavras: { texto: string; topo: number }[] = []
    const percorrer = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let no = percorrer.nextNode(); no; no = percorrer.nextNode()) {
      for (const parte of (no.textContent ?? '').matchAll(/\S+/g)) {
        const faixa = document.createRange()
        faixa.setStart(no, parte.index ?? 0)
        faixa.setEnd(no, (parte.index ?? 0) + parte[0].length)
        const caixa = faixa.getClientRects()[0]
        if (caixa) palavras.push({ texto: parte[0], topo: Math.round(caixa.top) })
      }
    }
    const linhas: string[][] = []
    let topoAtual: number | null = null
    let linhaAtual: string[] = []
    for (const palavra of palavras) {
      if (topoAtual === null || Math.abs(palavra.topo - topoAtual) > 4) {
        linhaAtual = []
        linhas.push(linhaAtual)
        topoAtual = palavra.topo
      }
      linhaAtual.push(palavra.texto)
    }
    return linhas.map((linha) => linha.join(' '))
  })
}

async function semPalavraOrfa(elemento: Locator) {
  const linhas = await linhasDoTexto(elemento)
  const ultima = linhas.at(-1) ?? ''
  const orfa = linhas.length > 1 && !ultima.includes(' ') && ultima.length <= 2
  expect(
    orfa,
    `última linha com uma palavra sozinha: "${ultima}" em ${JSON.stringify(linhas)}`,
  ).toBe(false)
}

test.describe('painel de alertas', () => {
  test('12 alertas de tipos misturados: uma caixa, linhas de duas linhas, sem rolagem lateral', async ({
    page,
  }, info) => {
    await prepararPainelDeAlertas(page, alertasMisturados())
    const painel = await abrirPainel(page)

    await expect(
      painel.getByRole('button', { name: /6 operações atrasadas/ }),
    ).toBeVisible()
    await expect(
      painel.getByRole('link', { name: /Risco climático, Talhão 07/ }),
    ).toBeVisible()
    // o resumo do grupo não termina com um "4" sozinho, e cada nome ("Talhão 01"), "e mais 4" e "5 não lidos" não se partem
    const grupo = painel.getByRole('button', { name: /6 operações atrasadas/ })
    await semPalavraOrfa(
      grupo.getByText('Talhão 01', { exact: true }).locator('xpath=../..'),
    )
    for (const nome of ['Talhão 01', 'Talhão 02']) {
      expect((await linhasDoTexto(grupo.getByText(nome, { exact: true }))).length).toBe(1)
    }
    expect((await linhasDoTexto(painel.getByText('5 não lidos'))).length).toBe(1)
    await expect(
      painel.getByRole('button', { name: 'Marcar todos como lidos' }),
    ).toBeEnabled()
    // nenhum botão repetido por alerta
    await expect(painel.getByRole('button', { name: 'Marcar como lido' })).toHaveCount(0)
    await conferir(page, 'alertas-12', info)
  })

  test('grupo aberto mostra cada alerta recuado e tocável', async ({ page }, info) => {
    await prepararPainelDeAlertas(page, alertasMisturados())
    const painel = await abrirPainel(page)

    const grupo = painel.getByRole('button', { name: /6 operações atrasadas/ })
    await grupo.click()
    await expect(grupo).toHaveAttribute('aria-expanded', 'true')
    await expect(
      painel.getByRole('link', { name: /Operação atrasada, Talhão 01/ }),
    ).toBeVisible()
    await conferir(page, 'alertas-grupo-aberto', info)
  })

  test('"Marcar todos como lidos" confirma em texto e tira o destaque das linhas', async ({
    page,
  }, info) => {
    await prepararPainelDeAlertas(page, alertasMisturados())
    const painel = await abrirPainel(page)
    await expect(painel.getByRole('status')).toHaveText('8 não lidos')

    const faixa = painel.getByRole('status').locator('..')
    const alturaAntes = (await faixa.boundingBox())?.height
    await painel.getByRole('button', { name: 'Marcar todos como lidos' }).click()

    await expect(painel.getByRole('status')).toHaveText('8 alertas marcados como lidos')
    await expect(painel.getByRole('status')).toBeFocused()
    expect((await faixa.boundingBox())?.height).toBe(alturaAntes)
    await expect(painel.getByText('Não lido,', { exact: false })).toHaveCount(0)
    await expect(
      painel.getByRole('button', { name: 'Marcar todos como lidos' }),
    ).toHaveCount(0)
    await conferir(page, 'alertas-todos-lidos', info)
  })

  test('um alerta só', async ({ page }, info) => {
    await prepararPainelDeAlertas(page, [alertaDaApi()])
    const painel = await abrirPainel(page)

    await expect(
      painel.getByRole('link', { name: /Operação atrasada, Talhão 01/ }),
    ).toBeVisible()
    await conferir(page, 'alertas-1', info)
  })

  test('nenhum alerta diz o próximo passo', async ({ page }, info) => {
    await prepararPainelDeAlertas(page, [])
    const painel = await abrirPainel(page)

    await expect(painel.getByText('Nenhum alerta')).toBeVisible()
    await expect(
      painel.getByRole('button', { name: 'Marcar todos como lidos' }),
    ).toHaveCount(0)
    await conferir(page, 'alertas-0', info)
  })

  test('a página de todos os alertas reaproveita a mesma linha', async ({
    page,
  }, info) => {
    await prepararPainelDeAlertas(page, alertasMisturados())
    await page.goto('/alertas')
    await expect(page.getByRole('heading', { level: 1, name: 'Alertas' })).toBeVisible()
    await esperarTelaPronta(page)

    await expect(
      page.getByRole('link', { name: /Operação atrasada, Talhão 01/ }),
    ).toBeVisible()
    await conferir(page, 'alertas-pagina', info)
  })
})
