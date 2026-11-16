import { expect, test, type Page } from '@playwright/test'
import { esperarTelaPronta } from './inspecao'
import { prepararSessao } from './sessao'
import { CELULAR, COMPUTADOR } from './telas'

/*
 * UI-01 no app de verdade (modo demo): menu agrupado, sempre com o nome de cada item,
 * gaveta no celular e assistente no menu (no cabeçalho, no celular). As 9 larguras ficam com a suíte de
 * responsividade; aqui basta uma de celular e uma de computador.
 */
test.skip(
  ({ viewport }) => ![CELULAR, COMPUTADOR].includes(viewport?.width ?? 0),
  `shell roda só em ${CELULAR} e ${COMPUTADOR}`,
)

async function abrirProdutores(page: Page) {
  await prepararSessao(page, { nome: 'produtores', rota: '/produtores' })
  await page.goto('/produtores')
  await esperarTelaPronta(page)
}

test('menu agrupado, sem "Módulo N"', async ({ page }, info) => {
  await abrirProdutores(page)
  if (info.project.use.viewport!.width < 1024) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
  }
  const menu = page.getByRole('navigation', { name: 'Navegação principal' }).last()

  await expect(menu.getByText('Cadastros', { exact: true })).toBeVisible()
  await expect(menu.getByText('Consultas', { exact: true })).toBeVisible()
  await expect(page.getByText(/Módulo \d/)).toHaveCount(0)
})

test('o menu mostra o nome inteiro de cada item e marca o aberto', async ({
  page,
}, info) => {
  await abrirProdutores(page)
  if (info.project.use.viewport!.width < 1024) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
  }
  const menu = page.getByRole('navigation', { name: 'Navegação principal' }).last()
  await expect(
    page.getByRole('button', { name: /Recolher menu|Expandir menu/ }),
  ).toHaveCount(0)

  // Nome cortado com reticências ("Documentação e relató…") é o defeito que este teste trava.
  const cortados = await menu.getByRole('link').evaluateAll((links) =>
    links
      .map((link) => link.querySelector('span'))
      .filter(
        (nome): nome is HTMLSpanElement => !!nome && nome.scrollWidth > nome.clientWidth,
      )
      .map((nome) => nome.textContent),
  )
  expect(cortados, 'nomes cortados no menu').toEqual([])
  await expect(menu.getByRole('link', { name: 'Produtores' })).toHaveAttribute(
    'aria-current',
    'page',
  )
})

test('gaveta: fecha com Esc e com toque fora, e navega', async ({ page }, info) => {
  test.skip(
    info.project.use.viewport!.width >= 1024,
    'gaveta só existe no celular e tablet',
  )
  await abrirProdutores(page)
  const abrir = page.getByRole('button', { name: 'Abrir menu' })
  const gaveta = page.getByRole('dialog', { name: 'Menu' })

  await abrir.click()
  await expect(gaveta).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(gaveta).toBeHidden()
  await expect(abrir).toBeFocused()

  await abrir.click()
  // Toque fora: à direita da gaveta, que ocupa no máximo 85% da largura.
  await page.mouse.click(info.project.use.viewport!.width - 10, 400)
  await expect(gaveta).toBeHidden()

  await abrir.click()
  await gaveta.getByRole('link', { name: 'Fazendas' }).click()
  await expect(page).toHaveURL(/\/fazendas$/)
  await expect(gaveta).toBeHidden()
})

test('assistente abre do menu (computador) ou do cabeçalho (celular) e devolve o foco', async ({
  page,
}, info) => {
  await abrirProdutores(page)
  const computador = info.project.use.viewport!.width >= 1024
  const botao = page
    .getByRole(computador ? 'complementary' : 'banner')
    .getByRole('button', { name: 'Assistente', exact: true })
  const fechar = page.getByRole('button', { name: 'Fechar assistente' })

  await botao.click()
  await expect(fechar).toBeVisible()
  await expect(botao).toHaveAttribute('aria-expanded', 'true')

  await fechar.click()
  await expect(fechar).toBeHidden()
  await expect(botao).toBeFocused()
})
