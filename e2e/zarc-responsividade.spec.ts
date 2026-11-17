import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test'
import { safra, simularTalhao, type OperacaoSimulada } from './apiSimulada'
import { esperarAnimacoes, esperarTelaPronta } from './inspecao'
import { problemasDaTela } from './linhaApoio'
import {
  PLANO_DENTRO,
  PLANO_FORA,
  janelaComFontesDiferentes,
  janelaDoPiorCaso,
  laudoDeCincoAmostras,
  simularLaudo,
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
 *  3. "Iniciar safra" em dois passos, com a peça do ZARC no passo 2;
 *  4. a janela com o laudo de onde saiu cada dado do solo (granulometria e argila de laudos diferentes,
 *     um deles sem data, com nome de arquivo longo sem espaço) e o seletor de solo aberto, com a
 *     segunda linha de descrição de cada opção;
 *  5. a revisão do laudo de cinco amostras sem profundidade: o aviso, as linhas Talhão e Camada e o
 *     "Alterar" aberto.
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

async function anexarImagem(page: Page, nome: string, info: TestInfo, recorte?: Locator) {
  const caminho = info.outputPath(`${nome}-${larguraDe(info)}.jpg`)
  // Com `recorte`, a imagem é só do trecho (a tela rola dentro do <main>, e o trecho pode estar abaixo da dobra).
  await (recorte ?? page).screenshot({ path: caminho, type: 'jpeg', quality: 60 })
  await info.attach(nome, { path: caminho, contentType: 'image/jpeg' })
}

/**
 * Mede o trecho (`seletor`) e a tela inteira e falha com a lista de problemas, cada um com o elemento
 * e a medida. Fora do trecho vale o `problemasDaTela` (que ignora os dois achados antigos da ficha,
 * registrados em e2e/linhaApoio.ts); dentro dele, nada é ignorado.
 */
async function conferir(
  page: Page,
  seletor: string,
  nome: string,
  info: TestInfo,
  recorte?: Locator,
  ignorar?: RegExp,
) {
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
      ) && !(ignorar?.test(p.detalhe) ?? false),
  )
  await info.attach('medida', {
    body: JSON.stringify({ trecho, tela }),
    contentType: 'application/json',
  })
  await anexarImagem(page, nome, info, recorte)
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

test.describe('janela de plantio: de qual laudo veio cada dado do solo', () => {
  test('granulometria e argila de laudos diferentes, um sem data', async ({
    page,
  }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaComFontesDiferentes())
    const janela = await abrirFicha(page)

    await expect(janela.getByText('Classe AD', { exact: true })).toBeVisible()
    await expect(janela.getByText('Granulometria de 12/03/2026')).toBeVisible()
    await expect(janela.getByText('Argila', { exact: true })).toBeVisible()
    await expect(janela.getByText('Análise sem data no laudo')).toBeVisible()
    await esperarAnimacoes(page)
    await conferir(page, JANELA, 'janela-fontes-diferentes', info)
  })

  test('o mesmo laudo nos dois dados: uma linha só', async ({ page }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaComFontesDiferentes({ mesmoLaudo: true }))
    const janela = await abrirFicha(page)

    await expect(janela.getByText('Laudo', { exact: true })).toBeVisible()
    await expect(janela.getByText('Análise de 12/03/2026')).toBeVisible()
    await expect(janela.getByText('Classe AD', { exact: true })).toHaveCount(0)
    await esperarAnimacoes(page)
    await conferir(page, JANELA, 'janela-fonte-mesmo-laudo', info)
  })

  test('seletor de solo aberto: cada opção com a sua descrição, sem estourar a tela', async ({
    page,
  }, info) => {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularZarc(page, janelaComFontesDiferentes())
    const janela = await abrirFicha(page)

    await janela.getByRole('combobox', { name: 'Grupo de solo' }).click()
    const lista = page.getByRole('listbox')
    await expect(lista).toBeVisible()
    await expect(
      lista.getByText('De 1,06 a 1,40 mm de água por cm de solo').first(),
    ).toBeVisible()
    await expect(
      lista.getByText('De 0,61 a 0,80 mm de água por cm de solo'),
    ).toBeVisible()
    await esperarAnimacoes(page)

    const caixa = await lista.boundingBox()
    const larguraTela = page.viewportSize()?.width ?? 0
    expect(caixa, 'lista aberta sem caixa').not.toBeNull()
    expect.soft(caixa!.x, 'lista passa da borda esquerda').toBeGreaterThanOrEqual(-1)
    expect
      .soft(caixa!.x + caixa!.width, 'lista passa da borda direita')
      .toBeLessThanOrEqual(larguraTela + 1)
    await conferir(page, '[role=listbox]', 'seletor-de-solo-aberto', info)
  })
})

/** O bloco da amostra: aviso, título, linhas Talhão e Camada, "Alterar" e os campos (o Card da revisão). */
const CARTAO_DA_AMOSTRA = '*:has(> [role=status]):has(dl)'
const LIGACAO = '.mb-5:has(> div > dl)'
/*
 * Anterior à revisão da ligação (e2e/responsividade.spec.ts já passa com o demo): os campos do bloco
 * recolhido "Mais teores" (placeholder "Não consta") ficam diagramados por baixo do bloco de adubação,
 * invisíveis, e a régua de sobreposição os mede assim. Fora do escopo desta suíte.
 */
const CAMPOS_RECOLHIDOS = /^<(input|select)> "(Não consta|1º cultivo|Não informada)/
const IGNORAR_NA_REVISAO = new RegExp(
  `${CAMPOS_RECOLHIDOS.source.slice(1)}|sobrepõe <(input|select)> "(Não consta|1º cultivo|Não informada|)`,
)
const rolarAoTopo = (page: Page) =>
  page.evaluate(() => document.querySelector('main')?.scrollTo(0, 0))

test.describe('revisão do laudo de cinco amostras sem profundidade', () => {
  async function abrirRevisao(page: Page, opcoes?: { arquivoLongo: boolean }) {
    await simularTalhao(page, [SAFRA_ATIVA])
    await simularLaudo(page, laudoDeCincoAmostras(opcoes))
    await page.goto('/talhoes/100/laudos/1/revisar')
    await esperarTelaPronta(page)
    await expect(
      page.getByRole('status').filter({ hasText: 'Este laudo tem 5 amostras' }),
    ).toBeVisible()
  }

  test('o aviso único e as linhas Talhão e Camada', async ({ page }, info) => {
    await abrirRevisao(page)

    await expect(
      page.getByText('Este laudo tem 5 amostras. Confira se cada uma é deste talhão.'),
    ).toHaveCount(1)
    await expect(page.getByText('Camada', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Alterar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    await esperarAnimacoes(page)
    await rolarAoTopo(page)
    await conferir(
      page,
      LIGACAO,
      'revisao-laudo-aviso',
      info,
      page.locator(CARTAO_DA_AMOSTRA),
      IGNORAR_NA_REVISAO,
    )
    await rolarAoTopo(page)
    await conferir(
      page,
      '[role=status]',
      'revisao-laudo-aviso-faixa',
      info,
      undefined,
      IGNORAR_NA_REVISAO,
    )
  })

  test('"Alterar" aberto, com outro talhão e a camada escolhidos', async ({
    page,
  }, info) => {
    await abrirRevisao(page)

    await page.getByRole('button', { name: 'Alterar' }).click()
    await expect(page.getByRole('button', { name: 'Fechar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await page.locator('select[id^="amostra-talhao-"]').selectOption({ index: 2 })
    await page.locator('select[id^="amostra-camada-"]').selectOption('0-20')
    await expect(page.getByText(/ao confirmar a leitura\./)).toBeVisible()
    await esperarAnimacoes(page)
    await rolarAoTopo(page)
    await conferir(
      page,
      LIGACAO,
      'revisao-laudo-alterar-aberto',
      info,
      page.locator(CARTAO_DA_AMOSTRA),
      IGNORAR_NA_REVISAO,
    )
  })

  test('nome de arquivo longo sem espaço na linha Arquivo não gera rolagem horizontal', async ({
    page,
  }, info) => {
    await abrirRevisao(page, { arquivoLongo: true })
    const arquivo = page
      .locator('dt', { hasText: /^Arquivo$/ })
      .locator('xpath=following-sibling::dd[1]')
    await expect(arquivo).toBeVisible()
    await rolarAoTopo(page)
    // O nome longo quebra dentro da linha: o dd não passa da caixa e a página não rola de lado.
    const medida = await arquivo.evaluate((dd) => {
      const r = dd.getBoundingClientRect()
      return {
        direita: Math.round(r.right),
        largura: document.documentElement.clientWidth,
        sobra: dd.scrollWidth - dd.clientWidth,
      }
    })
    expect
      .soft(medida.direita, 'dd Arquivo passa da borda da tela')
      .toBeLessThanOrEqual(medida.largura)
    expect
      .soft(medida.sobra, 'dd Arquivo com texto maior que a caixa')
      .toBeLessThanOrEqual(1)
    await conferir(
      page,
      LIGACAO,
      'revisao-laudo-arquivo-longo',
      info,
      page.locator(CARTAO_DA_AMOSTRA),
      IGNORAR_NA_REVISAO,
    )
  })
})
