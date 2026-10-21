import { expect, test, type Page } from '@playwright/test'
import { esperarTelaPronta } from './inspecao'
import { prepararSessao } from './sessao'
import { CELULAR, COMPUTADOR } from './telas'

/*
 * UI-01 no app de verdade (modo demo): menu agrupado, recolhido com nome no foco,
 * gaveta no celular e assistente no cabeçalho. As 9 larguras ficam com a suíte de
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
  await expect(menu.getByText('Conhecimento', { exact: true })).toBeVisible()
  await expect(page.getByText(/Módulo \d/)).toHaveCount(0)
})

test('recolhido, o Tab mostra o nome de cada item', async ({ page }, info) => {
  test.skip(
    info.project.use.viewport!.width < 1024,
    'menu recolhido só existe no computador',
  )
  await abrirProdutores(page)

  await page.getByRole('button', { name: 'Recolher menu' }).click()
  const fazendas = page.getByRole('link', { name: 'Fazendas', exact: true })
  await fazendas.focus()

  await expect(page.getByRole('tooltip')).toHaveText('Fazendas')
  await expect(fazendas).not.toHaveClass(/bg-sidebar-selecionado/)
  await expect(page.getByRole('link', { name: 'Produtores' })).toHaveClass(/bg-sidebar-selecionado/)

  await page.reload()
  await expect(page.getByRole('button', { name: 'Expandir menu' })).toBeVisible()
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

test('assistente abre pelo cabeçalho e devolve o foco ao fechar', async ({ page }) => {
  await abrirProdutores(page)
  const botao = page
    .getByRole('banner')
    .getByRole('button', { name: 'Assistente', exact: true })
  const fechar = page.getByRole('button', { name: 'Fechar assistente' })

  await botao.click()
  await expect(fechar).toBeVisible()
  await expect(botao).toHaveAttribute('aria-expanded', 'true')

  await fechar.click()
  await expect(fechar).toBeHidden()
  await expect(botao).toBeFocused()
})
