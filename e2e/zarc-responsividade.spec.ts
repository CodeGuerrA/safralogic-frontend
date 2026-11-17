import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test'
import { safra, simularTalhao, type OperacaoSimulada } from './apiSimulada'
import { esperarAnimacoes, esperarTelaPronta } from './inspecao'
import { problemasDaTela } from './linhaApoio'
import {
  PLANO_DENTRO,
  PLANO_FORA,
  janelaDoPiorCaso,
  medirTrecho,
  planoDe,
  simularZarc,
} from './zarcApoio'

/*
 * Responsividade das telas novas do ZARC, nas 9 larguras do método (projetos de playwright.config.ts):
 *  1. a ficha do talhão com a janela de plantio e a linha "Plano da safra" (plano dentro da janela,
 *     plano fora dela e sem plano);
 *  2. o modal "Planejar o plantio" aberto por essa linha (grade de decêndios a partir de 768 px,
 *     lista e régua abaixo);
 *  3. "Iniciar safra" em dois passos, com a peça do ZARC no passo 2.
 * API simulada por interceptação (sem o modo demo), com o pior caso: talhão, fazenda e município de
 * nome longo, duas culturas, quatro grupos de cultivar, portaria longa sem espaço e nível assumido.
 */

const iso = (dias: number) => {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}

/** Um plantio agendado e ainda pendente: acende a linha "Plantio agendado" e o losango da legenda. */
const PLANTIO_AGENDADO: OperacaoSimulada[] = [
  {
    id: 7,
    fieldId: 100,
    cycleId: '3',
    type: 'PLANTING',
    status: 'PENDING',
    date: iso(5),
    time: '07:00:00',
  },
]

const SAFRA_ATIVA = safra(3, 'Safra Soja 2026/27', 'ACTIVE')
const SAFRA_ENCERRADA = safra(2, 'Safra Soja 2025/26', 'COMPLETED')

const larguraDe = (info: TestInfo) => info.project.use.viewport?.width ?? 0

async function anexarImagem(page: Page, nome: string, info: TestInfo) {
  const caminho = info.outputPath(`${nome}-${larguraDe(info)}.jpg`)
  await page.screenshot({ path: caminho, type: 'jpeg', quality: 60 })
  await info.attach(nome, { path: caminho, contentType: 'image/jpeg' })
}

/**
 * Mede o trecho (`seletor`) e a tela inteira e falha com a lista de problemas, cada um com o elemento
 * e a medida. Fora do trecho vale o `problemasDaTela` (que ignora os dois achados antigos da ficha,
 * registrados em e2e/linhaApoio.ts); dentro dele, nada é ignorado.
 */
async function conferir(page: Page, seletor: string, nome: string, info: TestInfo) {
  const trecho = await medirTrecho(page, seletor)
  // Rádio e caixa de marcar de 20 px dentro de rótulo de 44 px: o `inspecionar` mede só o input, e o
  // `medirTrecho` já mede o rótulo, que é onde o dedo toca.
  const tela = (await problemasDaTela(page)).filter(
    (p) =>
      !(
        p.tipo === 'alvo-pequeno' &&
        ((seletor === DIALOGO && /^<input> .* tem 20×20px$/.test(p.detalhe)) ||
          // O link da fazenda no resumo da ficha é anterior ao ZARC (a base já o acusa).
          /^<a> "Fazenda /.test(p.detalhe))
      ),
  )
  await info.attach('medida', {
    body: JSON.stringify({ trecho, tela }),
    contentType: 'application/json',
  })
  await anexarImagem(page, nome, info)
  const problemas = [
    ...trecho.achados.map((a) => `[trecho] ${a.tipo}: ${a.detalhe}`),
    ...tela.map((p) => `[tela] ${p.tipo}: ${p.detalhe}`),
  ]
  expect(problemas, `${nome} a ${larguraDe(info)} px`).toEqual([])
}

const JANELA = '[role=region][aria-label="Janela de plantio"]'
const DIALOGO = '[role=dialog]'

async function abrirFicha(page: Page): Promise<Locator> {
  await page.goto('/talhoes/100')
  await esperarTelaPronta(page)
  const janela = page.getByRole('region', { name: 'Janela de plantio' })
  await expect(janela).toBeVisible()
  await expect(janela.getByText('Carregando a janela de plantio')).toHaveCount(0)
  await expect(janela.getByText('Fonte')).toBeVisible()
  return janela
}

async function abrirModalDoPlano(page: Page, janela: Locator): Promise<Locator> {
  await janela
    .getByRole('button', { name: /^(Mudar o plano|Planejar o plantio)$/ })
    .click()
  const modal = page.getByRole('dialog', { name: 'Planejar o plantio' })
  await expect(modal).toBeVisible()
  await expect(modal.getByText('Carregando a janela de plantio')).toHaveCount(0)
  await expect(modal.getByText('O que o ZARC diz desta data')).toBeVisible()
  await esperarAnimacoes(page)
  return modal
}

test.describe('ficha do talhão: janela de plantio e plano da safra', () => {
  test('plano dentro da janela', async ({ page }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA], { operacoes: PLANTIO_AGENDADO })
    await simularZarc(page, janelaDoPiorCaso(planoDe(PLANO_DENTRO)))
    const janela = await abrirFicha(page)

    await expect(janela.getByText('Plano da safra')).toBeVisible()
    await expect(
      janela.getByText('Dentro da janela do ZARC: risco de perda de 40%.'),
    ).toBeVisible()
    await expect(janela.getByText('Risco no plantio')).toBeVisible()
    await esperarAnimacoes(page)
    await conferir(page, JANELA, 'ficha-plano-dentro', info)
  })

  test('plano fora da janela, com grupo de nome longo', async ({ page }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA], { operacoes: PLANTIO_AGENDADO })
    await simularZarc(page, janelaDoPiorCaso(planoDe(PLANO_FORA)))
    const janela = await abrirFicha(page)

    await expect(janela.getByText('Plano da safra')).toBeVisible()
    await expect(janela.getByText(/Fora da janela do ZARC/)).toBeVisible()
    await esperarAnimacoes(page)
    await conferir(page, JANELA, 'ficha-plano-fora', info)
  })

  test('safra sem plano', async ({ page }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaDoPiorCaso())
    const janela = await abrirFicha(page)

    await expect(janela.getByText('Sem plano de plantio')).toBeVisible()
    await esperarAnimacoes(page)
    await conferir(page, JANELA, 'ficha-sem-plano', info)
  })
})

test.describe('modal "Planejar o plantio"', () => {
  test('aberto pela linha com o plano dentro da janela', async ({ page }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaDoPiorCaso(planoDe(PLANO_DENTRO)))
    const janela = await abrirFicha(page)
    const modal = await abrirModalDoPlano(page, janela)

    await expect(
      modal.getByText('Dentro da janela do ZARC: risco de perda de 40%.'),
    ).toBeVisible()
    await conferir(page, DIALOGO, 'planejar-dentro', info)
    await expect(modal.getByRole('button', { name: 'Salvar plano' })).toBeInViewport()
  })

  test('aberto pela linha com o plano fora da janela: pede a confirmação', async ({
    page,
  }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaDoPiorCaso(planoDe(PLANO_FORA)))
    const janela = await abrirFicha(page)
    const modal = await abrirModalDoPlano(page, janela)

    await expect(modal.getByText(/Fora da janela do ZARC/)).toBeVisible()
    await expect(
      modal.getByLabel('Entendi: o plantio fica fora da janela do ZARC'),
    ).toBeVisible()
    await conferir(page, DIALOGO, 'planejar-fora', info)
    await expect(modal.getByRole('button', { name: 'Salvar plano' })).toBeInViewport()
  })

  test('"Salvar plano" fora da janela sem marcar o Entendi: o erro aparece e o foco vai à caixa', async ({
    page,
  }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaDoPiorCaso(planoDe(PLANO_FORA)))
    const janela = await abrirFicha(page)
    const modal = await abrirModalDoPlano(page, janela)

    await modal.getByRole('button', { name: 'Salvar plano' }).click()

    await expect(modal.getByRole('alert')).toContainText(
      'Marque que entendeu a consequência',
    )
    await expect(
      modal.getByLabel('Entendi: o plantio fica fora da janela do ZARC'),
    ).toBeFocused()
    await esperarAnimacoes(page)
    await conferir(page, DIALOGO, 'planejar-fora-erro', info)
    await expect(modal.getByRole('button', { name: 'Salvar plano' })).toBeInViewport()
  })

  test('safra sem plano: nada escolhido ainda', async ({ page }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaDoPiorCaso())
    const janela = await abrirFicha(page)
    const modal = await abrirModalDoPlano(page, janela)

    await expect(
      modal.getByText('Escolha o grupo da cultivar para conferir a data.'),
    ).toBeVisible()
    await conferir(page, DIALOGO, 'planejar-vazio', info)
  })
})

test.describe('"Iniciar safra" em dois passos', () => {
  async function abrirIniciar(page: Page): Promise<Locator> {
    await simularTalhao(page, [SAFRA_ENCERRADA])
    await simularZarc(page, janelaDoPiorCaso())
    await page.goto('/talhoes/100?aba=safras')
    await esperarTelaPronta(page)
    await page.getByRole('button', { name: 'Iniciar safra' }).first().click()
    const dialogo = page.getByRole('dialog', { name: 'Iniciar safra' })
    await expect(dialogo).toBeVisible()
    await esperarAnimacoes(page)
    return dialogo
  }

  async function irParaOPasso2(page: Page, dialogo: Locator) {
    await dialogo.getByRole('button', { name: 'Continuar' }).click()
    await expect(dialogo.getByText('Passo 2 de 2', { exact: false })).toBeVisible()
    await expect(dialogo.getByText('Carregando a janela de plantio')).toHaveCount(0)
    await expect(dialogo.getByRole('radio', { name: /Planejar depois/ })).toBeVisible()
    await esperarAnimacoes(page)
  }

  test('passo 1: o início da safra', async ({ page }, info) => {
    const dialogo = await abrirIniciar(page)
    await expect(dialogo.getByText('Passo 1 de 2', { exact: false })).toBeVisible()
    await conferir(page, DIALOGO, 'iniciar-passo-1', info)
    await expect(dialogo.getByRole('button', { name: 'Continuar' })).toBeInViewport()
  })

  test('passo 2: a peça do ZARC, com "Planejar depois" marcado', async ({
    page,
  }, info) => {
    const dialogo = await abrirIniciar(page)
    await irParaOPasso2(page, dialogo)
    await expect(dialogo.getByRole('radio', { name: /Planejar depois/ })).toBeChecked()
    await expect(dialogo.getByLabel('Data prevista de plantio')).toHaveCount(0)
    await conferir(page, DIALOGO, 'iniciar-passo-2', info)
    await expect(dialogo.getByRole('button', { name: 'Iniciar safra' })).toBeInViewport()
  })

  test('passo 2: grupo e data fora da janela, com a confirmação', async ({
    page,
  }, info) => {
    const dialogo = await abrirIniciar(page)
    await irParaOPasso2(page, dialogo)

    await dialogo
      .getByRole('radio', { name: /Grupo III, ciclo tardio/ })
      .check({ force: true })
    await expect(dialogo.getByLabel('Data prevista de plantio')).toBeVisible()
    await dialogo
      .getByLabel('Data prevista de plantio')
      .fill(PLANO_FORA.plannedPlantingDate)
    await expect(dialogo.getByText(/Fora da janela do ZARC/)).toBeVisible()
    await expect(
      dialogo.getByLabel('Entendi: o plantio fica fora da janela do ZARC'),
    ).toBeVisible()
    await esperarAnimacoes(page)
    await conferir(page, DIALOGO, 'iniciar-passo-2-fora', info)
    await expect(dialogo.getByRole('button', { name: 'Iniciar safra' })).toBeInViewport()
  })
})
