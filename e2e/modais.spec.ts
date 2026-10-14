import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { esperarAnimacoes, esperarTelaPronta } from './inspecao'
import { prepararSessao } from './sessao'
import { CELULAR, COMPUTADOR } from './telas'

/*
 * UI-03 no app de verdade (modo demo), pelo cadastro de produtor: os outros modais
 * usam a mesma base (ModalPadrao), coberta nos testes de unidade de cada um.
 */
test.skip(
  ({ viewport }) => ![CELULAR, COMPUTADOR].includes(viewport?.width ?? 0),
  `modais rodam só em ${CELULAR} e ${COMPUTADOR}`,
)

async function abrirCadastro(page: Page) {
  await prepararSessao(page, { nome: 'produtores', rota: '/produtores' })
  await page.goto('/produtores')
  await esperarTelaPronta(page)
  await page.getByRole('button', { name: 'Cadastrar produtor' }).click()
  const modal = page.getByRole('dialog', { name: 'Cadastrar produtor' })
  await expect(modal).toBeVisible()
  await esperarAnimacoes(page)
  return modal
}

test('no celular ocupa a tela inteira; no computador fica centralizado', async ({
  page,
}, info) => {
  const modal = await abrirCadastro(page)
  const { width, height } = info.project.use.viewport!
  const caixa = (await modal.boundingBox())!

  if (width < 640) {
    expect(caixa).toEqual({ x: 0, y: 0, width, height })
  } else {
    // Cadastro em seções com resumo ao lado (padrão Emater): até max-w-5xl.
    expect(caixa.width).toBeLessThanOrEqual(1024)
    expect(Math.abs(caixa.x + caixa.width / 2 - width / 2)).toBeLessThan(2)
  }
})

test('com algo digitado, fechar pergunta; "Descartar" fecha', async ({ page }) => {
  const modal = await abrirCadastro(page)

  await modal.getByLabel('Nome').fill('João')
  await page.keyboard.press('Escape')
  const confirmacao = page.getByRole('alertdialog', { name: 'Descartar o cadastro?' })
  await expect(confirmacao).toBeVisible()

  await confirmacao.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(modal.getByLabel('Nome')).toHaveValue('João')

  await modal.getByRole('button', { name: 'Cancelar' }).click()
  await confirmacao.getByRole('button', { name: 'Descartar' }).click()
  await expect(modal).toBeHidden()
})

test('erro do campo diz como corrigir, embaixo dele', async ({ page }) => {
  const modal = await abrirCadastro(page)

  await modal.getByLabel('CPF ou CNPJ').fill('123')
  await modal.getByRole('button', { name: 'Salvar produtor' }).click()

  await expect(
    modal.getByText('Você digitou 3 números. O CPF tem 11 e o CNPJ tem 14.'),
  ).toBeVisible()
  await expect(modal.getByLabel('CPF ou CNPJ')).toHaveAttribute('aria-invalid', 'true')
})

test('AA no modal', async ({ page }) => {
  await abrirCadastro(page)

  // Só o modal: o fundo é a tela de produtores, com as falhas dela no PENDENTES_AA.
  const { violations } = await new AxeBuilder({ page })
    .include('[role="dialog"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  const graves = violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
  expect(graves).toEqual([])
})
