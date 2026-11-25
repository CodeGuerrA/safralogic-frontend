import { expect, test, type Locator, type Page, type Route } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { esperarTelaPronta, inspecionar } from './inspecao'

/*
 * Cartão "Você estava em: …" do assistente nas 9 larguras, sem modo demo e sem senha: a sessão é um
 * token falso só com o payload, e a API inteira (stream em SSE, retomar e descartar) é interceptada.
 * Nada daqui fala com o backend.
 */

const PASTA_PRINTS = process.env.PASTA_PRINTS

function base64url(objeto: unknown) {
  return Buffer.from(JSON.stringify(objeto)).toString('base64url')
}

function tokenDeTeste() {
  const payload = {
    name: 'Ana Souza',
    email: 'ana@exemplo.test',
    preferred_username: 'ana',
    sub: 'teste-1',
    exp: Math.floor(Date.now() / 1000) + 86_400,
    realm_access: { roles: ['AGRONOMO'] },
  }
  return `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url(payload)}.x`
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
}

function sse(eventos: unknown[]) {
  return eventos.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('')
}

interface Item {
  label: string
  value: string
}

function tarefa(title: string, collected: Item[], missing: string[]) {
  return { event: 'suspended_task', title, collected, missing }
}

const PADRAO = tarefa(
  'cadastro de fazenda',
  [
    { label: 'Nome', value: 'Esperança' },
    { label: 'Cidade', value: 'Sorriso' },
  ],
  ['Área em hectares', 'Estado'],
)

const SEM_ITENS = tarefa('cadastro de talhão', [], ['Nome do talhão', 'Fazenda', 'Área em hectares'])

/** Pior caso realista (break-ui): título e rótulo longos, e-mail e CNPJ sem quebra, 8 itens, muitos campos faltando. */
const PIOR_CASO = tarefa(
  'cadastro do produtor rural Bartholomew Fitzgerald-Wiśniewska da Silva Junior e da Cooperativa Agropecuária Esperança do Norte',
  [
    { label: 'Nome completo do produtor responsável pela propriedade', value: 'Bartholomew Fitzgerald-Wiśniewska da Silva Junior' },
    { label: 'E-mail', value: 'bartholomew.fitzgerald@northwind-industries-holdings.example.com' },
    { label: 'CNPJ', value: '12345678000195' },
    { label: 'CPF', value: '123.456.789-09' },
    { label: 'Telefone', value: '(66) 99999-0000' },
    { label: 'Cidade', value: 'Lucas do Rio Verde' },
    { label: 'Inscrição estadual', value: '131234567890123456789' },
    { label: 'Observação', value: 'Aplicar somente com vento abaixo de 10 km/h e sem previsão de chuva nas próximas seis horas' },
  ],
  [
    'Nome da fazenda',
    'Área total em hectares',
    'Estado',
    'Município da sede',
    'Endereço da sede',
    'Latitude da entrada principal',
    'Longitude da entrada principal',
    'Responsável técnico',
  ],
)

type Roteiro = unknown[]

interface Cenario {
  /** Resposta a cada envio, na ordem. */
  roteiro: Roteiro[]
  chamadas: string[]
  mensagens: string[]
}

const TEXTO_TEMPO = 'Hoje em Sorriso deve fazer sol, máxima de 33 °C e sem chuva.'

/** A conversa do antes e depois: começa a coleta, muda de assunto e a segunda resposta traz (ou não) o cartão. */
function conversa(cartao: unknown | null): Roteiro[] {
  return [
    [{ delta: 'Certo. Qual é a área da fazenda, em hectares, e o estado?' }],
    [{ delta: TEXTO_TEMPO }, ...(cartao ? [cartao] : [])],
  ]
}

async function interceptarApi(page: Page, cenario: Cenario) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    const stream = (corpo: string) =>
      route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'text/event-stream' }, body: corpo })
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })

    if (url.pathname.endsWith('/ai/stream')) {
      const { message } = req.postDataJSON() as { message: string }
      cenario.mensagens.push(message)
      cenario.chamadas.push('POST /ai/stream')
      return stream(sse(cenario.roteiro.shift() ?? [{ delta: 'Certo.' }]))
    }
    if (url.pathname.endsWith('/ai/suspended-task/resume') && req.method() === 'POST') {
      cenario.chamadas.push('POST /ai/suspended-task/resume')
      return stream(sse([{ delta: 'Voltando ao cadastro. Qual é a área da fazenda?' }]))
    }
    if (url.pathname.endsWith('/ai/suspended-task') && req.method() === 'DELETE') {
      cenario.chamadas.push('DELETE /ai/suspended-task')
      return stream(sse([{ delta: 'Tarefa descartada.' }]))
    }

    return route.fulfill({
      status: 200,
      headers: { ...CORS, 'content-type': 'application/json' },
      json: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    })
  })
}

async function abrirAssistente(page: Page, largura: number) {
  await page.addInitScript((token) => {
    sessionStorage.setItem('safraLogic_access_token', token)
    sessionStorage.setItem('safraLogic_refresh_token', 'refresh-de-teste')
  }, tokenDeTeste())
  await page.goto('/produtores')
  await esperarTelaPronta(page)
  const computador = largura >= 1024
  await page
    .getByRole(computador ? 'complementary' : 'banner')
    .getByRole('button', { name: 'Assistente', exact: true })
    .click()
  await expect(page.getByRole('button', { name: 'Fechar assistente' })).toBeVisible()
}

async function enviar(page: Page, texto: string) {
  await page.getByLabel('Mensagem para o assistente').fill(texto)
  await page.getByRole('button', { name: 'Enviar' }).click()
}

async function foto(page: Page, nome: string, largura: number) {
  if (!PASTA_PRINTS || ![390, 1440].includes(largura)) return
  // O fade de 120 ms do cartão (reduced-motion) não pode aparecer meio apagado na foto.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
  await page.screenshot({ path: `${PASTA_PRINTS}/${nome}-${largura}.png` })
}

const CARTAO = 'section[aria-label="Tarefa em espera"]'

/** Nada do cartão passa da janela do chat nem da tela, e nenhum filho passa da borda do cartão. */
async function semEstouro(page: Page) {
  const caixas = await page.evaluate((seletor) => {
    const log = document.querySelector('[role="log"]')!.getBoundingClientRect()
    const cartao = document.querySelector(seletor)
    const caixa = cartao?.getBoundingClientRect()
    return {
      log: { l: log.left, r: log.right },
      cartao: caixa ? { l: caixa.left, r: caixa.right } : null,
      rolagemX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      filhoEstoura: cartao
        ? Array.from(cartao.querySelectorAll('*')).some((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && (r.right > caixa!.right + 1 || r.left < caixa!.left - 1)
          })
        : false,
      // Texto cortado: algum elemento do cartão com conteúdo mais largo que a própria caixa.
      textoCortado: cartao
        ? Array.from(cartao.querySelectorAll('dt, dd, h3, h4, span')).some((el) => el.scrollWidth > el.clientWidth + 1)
        : false,
    }
  }, CARTAO)
  expect(caixas.rolagemX).toBe(false)
  expect(caixas.filhoEstoura).toBe(false)
  expect(caixas.textoCortado).toBe(false)
  if (caixas.cartao) {
    expect(caixas.cartao.l).toBeGreaterThanOrEqual(caixas.log.l - 1)
    expect(caixas.cartao.r).toBeLessThanOrEqual(caixas.log.r + 1)
  }
}

/** Botões do cartão: lado a lado, mesma largura e altura, bordas batendo e 44 px de alvo abaixo de 1024 px. */
async function botoesSimetricos(retomar: Locator, descartar: Locator, largura: number) {
  const a = (await retomar.boundingBox())!
  const b = (await descartar.boundingBox())!
  expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1)
  expect(Math.abs(a.height - b.height)).toBeLessThanOrEqual(1)
  expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(1)
  expect(b.x).toBeGreaterThan(a.x + a.width - 1)
  if (largura < 1024) {
    expect(a.height).toBeGreaterThanOrEqual(44)
    expect(b.height).toBeGreaterThanOrEqual(44)
  }
}

async function mudarDeAssunto(page: Page, cenario: Cenario, cartao: unknown | null) {
  cenario.roteiro = conversa(cartao)
  await enviar(page, 'Quero cadastrar a fazenda Esperança, em Sorriso.')
  await expect(page.getByText('Qual é a área da fazenda, em hectares, e o estado?')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enviar' })).toBeVisible()
  await enviar(page, 'Qual a previsão do tempo em Sorriso?')
  await expect(page.getByText(TEXTO_TEMPO)).toBeVisible()
  // Medidas e cores só valem com o cartão parado: a entrada (0,18 s) e a transição dos botões (150 ms) alteram caixa e cor no meio do caminho.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animacao) => animacao.finished)))
}

test('antes: a resposta depois da mudança de assunto termina sem cartão', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await mudarDeAssunto(page, cenario, null)

  await expect(page.locator(CARTAO)).toHaveCount(0)
  await foto(page, 'tarefa-em-espera-antes', largura)
})

test('depois: o cartão aparece abaixo do texto, sem estouro, com botões simétricos e foco visível', async ({
  page,
}, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await mudarDeAssunto(page, cenario, PADRAO)

  const cartao = page.getByRole('region', { name: 'Tarefa em espera' })
  await expect(cartao).toBeVisible()
  await expect(cartao.getByRole('heading', { name: 'Você estava em: cadastro de fazenda' })).toBeVisible()
  const informado = cartao.getByRole('group', { name: 'Já informado' })
  await expect(informado.getByText('Nome', { exact: true })).toBeVisible()
  await expect(informado.getByText('Sorriso')).toBeVisible()
  await expect(cartao.getByText('Área em hectares, Estado')).toBeVisible()
  await semEstouro(page)

  const retomar = cartao.getByRole('button', { name: 'Retomar' })
  const descartar = cartao.getByRole('button', { name: 'Descartar' })
  await botoesSimetricos(retomar, descartar, largura)

  // A foto é do estado de repouso: sem foco em nenhum botão (o foco só entra no teste de teclado abaixo).
  await expect(retomar).not.toBeFocused()
  await foto(page, 'tarefa-em-espera-depois', largura)

  // Teclado: a ordem é Retomar, depois Descartar, com o foco visível.
  await retomar.focus()
  await page.keyboard.press('Tab')
  await expect(descartar).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(retomar).toBeFocused()
  const anel = await retomar.evaluate((el) => {
    const e = getComputedStyle(el)
    return { estilo: e.outlineStyle, sombra: e.boxShadow }
  })
  expect(anel.estilo !== 'none' || anel.sombra !== 'none').toBe(true)

  // O cartão vem depois do texto da resposta.
  const ordem = await page.evaluate((seletor) => {
    const texto = Array.from(document.querySelectorAll('[role="log"] p')).find((p) => p.textContent?.includes('previsão') || p.textContent?.includes('sol'))
    const secao = document.querySelector(seletor)
    return !!texto && !!secao && !!(texto.compareDocumentPosition(secao) & Node.DOCUMENT_POSITION_FOLLOWING)
  }, CARTAO)
  expect(ordem).toBe(true)
})

test('pior caso: título, rótulo e valores longos, e-mail e CNPJ sem quebra, 8 itens e 8 campos faltando', async ({
  page,
}, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await mudarDeAssunto(page, cenario, PIOR_CASO)

  const cartao = page.getByRole('region', { name: 'Tarefa em espera' })
  await expect(cartao).toBeVisible()
  await expect(cartao.locator('dd')).toHaveCount(9)
  await expect(cartao.getByText('12345678000195')).toBeVisible()
  await expect(cartao.getByText('bartholomew.fitzgerald@northwind-industries-holdings.example.com')).toBeVisible()
  await semEstouro(page)
  await botoesSimetricos(
    cartao.getByRole('button', { name: 'Retomar' }),
    cartao.getByRole('button', { name: 'Descartar' }),
    largura,
  )

  const { problemas } = await inspecionar(page)
  const doCartao = problemas.filter((p) => /Retomar|Descartar|Já informado|Você estava/.test(p.detalhe) || p.tipo === 'rolagem-horizontal' || p.tipo === 'fora-da-tela' || p.tipo === 'cortado')
  expect(JSON.stringify(doCartao)).toBe('[]')
  await foto(page, 'tarefa-em-espera-pior-caso', largura)
})

test('sem nada informado: o bloco "Já informado" some e só fica a linha Falta', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await mudarDeAssunto(page, cenario, SEM_ITENS)

  const cartao = page.getByRole('region', { name: 'Tarefa em espera' })
  await expect(cartao.getByRole('heading', { name: 'Você estava em: cadastro de talhão' })).toBeVisible()
  await expect(cartao.getByText('Já informado')).toHaveCount(0)
  await expect(cartao.getByText('Nome do talhão, Fazenda, Área em hectares')).toBeVisible()
  await semEstouro(page)
  await foto(page, 'tarefa-em-espera-sem-itens', largura)
})

test('Retomar chama POST /ai/suspended-task/resume e mostra a resposta; o cartão some', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await mudarDeAssunto(page, cenario, PADRAO)

  await page.getByRole('region', { name: 'Tarefa em espera' }).getByRole('button', { name: 'Retomar' }).click()

  await expect(page.getByText('Voltando ao cadastro. Qual é a área da fazenda?')).toBeVisible()
  await expect(page.locator(CARTAO)).toHaveCount(0)
  expect(cenario.chamadas.filter((c) => c.includes('suspended-task'))).toEqual(['POST /ai/suspended-task/resume'])
})

test('Descartar chama DELETE /ai/suspended-task e mostra a resposta; o cartão some', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await mudarDeAssunto(page, cenario, PADRAO)

  await page.getByRole('region', { name: 'Tarefa em espera' }).getByRole('button', { name: 'Descartar' }).click()

  await expect(page.getByText('Tarefa descartada.')).toBeVisible()
  await expect(page.locator(CARTAO)).toHaveCount(0)
  expect(cenario.chamadas.filter((c) => c.includes('suspended-task'))).toEqual(['DELETE /ai/suspended-task'])
})

test('resposta seguinte sem o aviso tira o cartão (tarefa retomada por texto ou vencida)', async ({ page }, info) => {
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, info.project.use.viewport!.width)
  await mudarDeAssunto(page, cenario, PADRAO)
  await expect(page.locator(CARTAO)).toHaveCount(1)

  cenario.roteiro = [[{ delta: 'Essa tarefa expirou. Me diga de novo o que quer fazer.' }]]
  await enviar(page, 'Voltar ao cadastro')

  await expect(page.getByText('Essa tarefa expirou. Me diga de novo o que quer fazer.')).toBeVisible()
  await expect(page.locator(CARTAO)).toHaveCount(0)
})

for (const movimento of ['reduce', 'no-preference'] as const) {
  test(`entrada do cartão com prefers-reduced-motion: ${movimento}`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: movimento })
    const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
    await interceptarApi(page, cenario)
    await abrirAssistente(page, info.project.use.viewport!.width)
    await mudarDeAssunto(page, cenario, PADRAO)

    const animacao = await page.locator(CARTAO).evaluate((el) => {
      const e = getComputedStyle(el)
      return { nome: e.animationName, duracao: e.animationDuration }
    })
    if (movimento === 'reduce') {
      expect(animacao).toEqual({ nome: 'cartao-acao-estado-fade', duracao: '0.12s' })
    } else {
      expect(animacao).toEqual({ nome: 'cartao-acao-estado', duracao: '0.18s' })
    }
  })
}

test('acessibilidade AA: o cartão do pior caso passa no axe (wcag2a, wcag2aa, wcag21aa)', async ({ page }, info) => {
  const cenario: Cenario = { roteiro: [], chamadas: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, info.project.use.viewport!.width)
  await mudarDeAssunto(page, cenario, PIOR_CASO)
  await expect(page.locator(CARTAO)).toBeVisible()
  const { violations } = await new AxeBuilder({ page })
    .include(CARTAO)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})
