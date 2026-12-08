import { expect, test, type Page, type Route } from '@playwright/test'
import { esperarFimDasAnimacoes, esperarTelaPronta, inspecionar } from './inspecao'

/*
 * Cartão de confirmação do assistente nas 9 larguras, sem modo demo e sem senha: a sessão
 * é um token falso só com o payload, e a API inteira (stream em SSE e /ai/actions/*) é
 * interceptada. Nada daqui fala com o backend.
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

const VENCE = () => new Date(Date.now() + 10 * 60_000).toISOString()

const PROPOSTAS: Record<string, unknown[]> = {
  editar: [
    { delta: 'Encontrei a fazenda. Confira a alteração antes de salvar.' },
    {
      event: 'pending_action',
      id: 'acao-1',
      type: 'UPDATE',
      summary: ['Fazenda: Esperança', 'Cidade: Sorriso → Sinop', 'Área: 1.200 ha → 1.350 ha'],
      link: '/fazendas/12',
      expiresAt: 'VENCE',
    },
  ],
  longo: [
    { delta: 'Confira.' },
    {
      event: 'pending_action',
      id: 'acao-3',
      type: 'RESCHEDULE',
      summary: [
        'Operação: Pulverização aérea de fungicida em soja (segunda aplicação)',
        'Talhão: Talhão Norte da Fazenda Santa Maria do Rio das Almas Grandes',
        'Data: 12/11/2026 08:00 → 19/11/2026 07:30',
        'Responsável: Bartholomew Fitzgerald-Wiśniewska da Silva Junior',
        'Observação: aplicar somente com vento abaixo de 10 km/h e sem previsão de chuva nas próximas seis horas',
      ],
      link: null,
      expiresAt: 'VENCE',
    },
  ],
  escolher: [
    { delta: 'Achei mais de uma fazenda com esse nome. Qual delas?' },
    {
      event: 'choices',
      items: [
        { label: 'Esperança, Sorriso', value: 'Fazenda Esperança de Sorriso' },
        { label: 'Esperança, Sinop', value: 'Fazenda Esperança de Sinop', detail: 'Produtor Bartholomew Fitzgerald-Wiśniewska, 1.350 ha' },
        { label: 'Talhão 1, Fazenda Esperança do Norte, Lucas do Rio Verde', value: 'Talhão 1 Esperança do Norte' },
      ],
    },
  ],
}

interface Cenario {
  decisoes: string[]
  mensagens: string[]
  desfazerFalha?: boolean
}

async function interceptarApi(page: Page, cenario: Cenario) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })

    if (url.pathname.endsWith('/ai/stream')) {
      const { message } = req.postDataJSON() as { message: string }
      cenario.mensagens.push(message)
      const chave = Object.keys(PROPOSTAS).find((k) => message.includes(k)) ?? 'editar'
      const corpo = sse(PROPOSTAS[chave]!).replaceAll('VENCE', VENCE())
      return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'text/event-stream' }, body: corpo })
    }

    const decisao = /\/ai\/actions\/([^/]+)\/(confirm|cancel|undo)$/.exec(url.pathname)
    if (decisao) {
      const [, id, acao] = decisao
      cenario.decisoes.push(`${acao}:${id}`)
      const json = {
        confirm: { status: 'SAVED', message: 'Fazenda atualizada.', link: '/fazendas/12', undoActionId: 'undo-1' },
        cancel: { status: 'CANCELLED', message: 'Pedido cancelado.' },
        undo: cenario.desfazerFalha
          ? { status: 'FAILED', message: 'O registro mudou depois da alteração; o desfazer foi cancelado.' }
          : { status: 'UNDONE', message: 'Fazenda Esperança voltou aos dados anteriores.', link: '/fazendas/12' },
      }[acao!]
      return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, json })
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
  await esperarFimDasAnimacoes(page)
  await page.screenshot({ path: `${PASTA_PRINTS}/${nome}-${largura}.png` })
}

/** Nada do cartão passa da janela do chat nem da tela. */
async function semEstouro(page: Page) {
  const caixas = await page.evaluate(() => {
    const log = document.querySelector('[role="log"]')!.getBoundingClientRect()
    const cartao = document.querySelector('[role="log"] section[aria-label]')?.getBoundingClientRect()
    return {
      log: { l: log.left, r: log.right },
      cartao: cartao ? { l: cartao.left, r: cartao.right } : null,
      rolagemX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      filhoEstoura: Array.from(document.querySelectorAll('[role="log"] section[aria-label] *')).some((el) => {
        const r = el.getBoundingClientRect()
        const c = el.closest('[role="log"] section[aria-label]')!.getBoundingClientRect()
        return r.width > 0 && (r.right > c.right + 1 || r.left < c.left - 1)
      }),
    }
  })
  expect(caixas.rolagemX).toBe(false)
  expect(caixas.filhoEstoura).toBe(false)
  if (caixas.cartao) {
    expect(caixas.cartao.l).toBeGreaterThanOrEqual(caixas.log.l - 1)
    expect(caixas.cartao.r).toBeLessThanOrEqual(caixas.log.r + 1)
  }
}

test('proposta: aguardando, confirma, abre e desfaz, sem estouro e com alvos de 44 px no celular', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { decisoes: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await enviar(page, 'editar a fazenda Esperança')

  const cartao = page.getByRole('region', { name: 'Alteração de cadastro' })
  await expect(cartao).toBeVisible()
  await expect(cartao.getByText('Ainda não foi salvo')).toBeVisible()
  await expect(cartao.getByText(/vale até \d{2}:\d{2}/)).toBeVisible()
  await expect(cartao.locator('del', { hasText: 'Sorriso' })).toBeVisible()
  await semEstouro(page)

  const confirmar = cartao.getByRole('button', { name: 'Confirmar' })
  const cancelar = cartao.getByRole('button', { name: 'Descartar' })
  if (largura < 1024) {
    for (const botao of [confirmar, cancelar]) {
      const caixa = await botao.boundingBox()
      expect(caixa!.height).toBeGreaterThanOrEqual(44)
    }
  }

  // teclado: a ordem é Confirmar, depois Descartar, com o foco visível
  await confirmar.focus()
  await page.keyboard.press('Tab')
  await expect(cancelar).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(confirmar).toBeFocused()
  const anel = await confirmar.evaluate((el) => {
    const e = getComputedStyle(el)
    return { estilo: e.outlineStyle, largura: parseFloat(e.outlineWidth), sombra: e.boxShadow }
  })
  expect(anel.estilo !== 'none' || anel.sombra !== 'none').toBe(true)
  await foto(page, 'cartao-aguardando', largura)

  await confirmar.click()
  await expect(cartao.getByText('Salvo', { exact: true })).toBeVisible()
  await expect(cartao.getByText('Fazenda atualizada.')).toBeVisible()
  await expect(cartao.getByRole('link', { name: 'Abrir' })).toHaveAttribute('href', '/fazendas/12')
  await expect(cartao.getByRole('button', { name: 'Confirmar' })).toHaveCount(0)
  expect(cenario.decisoes).toEqual(['confirm:acao-1'])
  await semEstouro(page)
  await foto(page, 'cartao-salvo', largura)

  await cartao.getByRole('button', { name: 'Desfazer' }).click()
  await expect(cartao.getByText('Desfeito', { exact: true })).toBeVisible()
  await expect(
    cartao.getByText('A alteração foi desfeita. Fazenda Esperança voltou aos dados anteriores.', { exact: true }),
  ).toBeVisible()
  expect(cenario.decisoes).toEqual(['confirm:acao-1', 'undo:undo-1'])
  await semEstouro(page)
  await foto(page, 'cartao-desfeito', largura)
})

test('Abrir leva à tela do registro e fecha a janela, que cobria a tela', async ({ page }, info) => {
  const cenario: Cenario = { decisoes: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, info.project.use.viewport!.width)
  await enviar(page, 'editar a fazenda Esperança')
  const cartao = page.getByRole('region', { name: 'Alteração de cadastro' })
  await cartao.getByRole('button', { name: 'Confirmar' }).click()
  await cartao.getByRole('link', { name: 'Abrir' }).click()
  await expect(page).toHaveURL(/\/fazendas\/12$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

for (const movimento of ['reduce', 'no-preference'] as const) {
  test(`troca de situação do cartão com prefers-reduced-motion: ${movimento}`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: movimento })
    const cenario: Cenario = { decisoes: [], mensagens: [] }
    await interceptarApi(page, cenario)
    await abrirAssistente(page, info.project.use.viewport!.width)
    await enviar(page, 'editar a fazenda Esperança')
    const cartao = page.getByRole('region', { name: 'Alteração de cadastro' })
    await cartao.getByRole('button', { name: 'Confirmar' }).click()
    await expect(cartao.getByText('Salvo', { exact: true })).toBeVisible()

    const animacao = await cartao.locator('header .cartao-acao-estado').evaluate((el) => {
      const e = getComputedStyle(el)
      // As regras vivem dentro de @layer, então a busca desce pelos blocos.
      const descer = (lista: CSSRuleList): CSSRule[] =>
        Array.from(lista).flatMap((r) => [r, ...('cssRules' in r ? descer((r as CSSGroupingRule).cssRules) : [])])
      const regras = Array.from(document.styleSheets).flatMap((folha) => descer(folha.cssRules))
      const quadros = (nome: string) =>
        regras.flatMap((r) => (r instanceof CSSKeyframesRule && r.name === nome ? [r.cssText] : []))[0] ?? ''
      return {
        nome: e.animationName,
        duracao: e.animationDuration,
        quadrosFade: quadros('cartao-acao-estado-fade'),
        quadrosSubida: quadros('cartao-acao-estado'),
      }
    })
    if (movimento === 'reduce') {
      expect(animacao.nome).toBe('cartao-acao-estado-fade')
      expect(animacao.duracao).toBe('0.12s')
      expect(animacao.quadrosFade).toContain('opacity')
      expect(animacao.quadrosFade).not.toContain('transform')
    } else {
      expect(animacao.nome).toBe('cartao-acao-estado')
      expect(animacao.duracao).toBe('0.18s')
      expect(animacao.quadrosSubida).toContain('translateY(4px)')
    }
  })
}

test('descartar fecha o cartão como descartado e nada é confirmado', async ({ page }, info) => {
  const cenario: Cenario = { decisoes: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, info.project.use.viewport!.width)
  await enviar(page, 'editar a fazenda')
  const cartao = page.getByRole('region', { name: 'Alteração de cadastro' })
  await cartao.getByRole('button', { name: 'Descartar' }).click()
  await expect(cartao.getByText('Descartado', { exact: true })).toBeVisible()
  expect(cenario.decisoes).toEqual(['cancel:acao-1'])
})

test('valores longos e muitas linhas quebram dentro do cartão', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { decisoes: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await enviar(page, 'longo')
  const cartao = page.getByRole('region', { name: 'Remarcação' })
  await expect(cartao).toBeVisible()
  await semEstouro(page)
  const problemas = await inspecionar(page)
  expect(JSON.stringify(problemas)).not.toMatch(/fora da tela|cortado/i)
  await foto(page, 'cartao-longo', largura)
})

test('escolhas: lista rotulada pela pergunta, tocar envia o valor e desliga as demais', async ({ page }, info) => {
  const largura = info.project.use.viewport!.width
  const cenario: Cenario = { decisoes: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, largura)
  await enviar(page, 'escolher')
  const grupo = page.getByRole('group', { name: 'Achei mais de uma fazenda com esse nome. Qual delas?' })
  await expect(grupo.getByRole('button')).toHaveCount(3)
  await expect(grupo.getByText('Produtor Bartholomew Fitzgerald-Wiśniewska, 1.350 ha')).toBeVisible()
  await expect(grupo.getByText('Ou responda com o número.')).toBeVisible()
  await semEstouro(page)
  const problemas = await inspecionar(page)
  expect(JSON.stringify(problemas)).not.toMatch(/fora da tela|cortado/i)

  // Todas as linhas com a mesma largura e alvo de 44 px.
  const caixas = await Promise.all((await grupo.getByRole('button').all()).map((b) => b.boundingBox()))
  expect(new Set(caixas.map((c) => Math.round(c!.width))).size).toBe(1)
  for (const c of caixas) expect(c!.height).toBeGreaterThanOrEqual(44)

  // Teclado: anel de contorno por dentro da linha (a caixa corta o que passa da borda).
  const primeira = grupo.getByRole('button').first()
  await primeira.focus()
  await page.keyboard.press('Tab')
  await expect(grupo.getByRole('button').nth(1)).toBeFocused()
  const anel = await grupo.getByRole('button').nth(1).evaluate((el) => {
    const e = getComputedStyle(el)
    return { estilo: e.outlineStyle, largura: parseFloat(e.outlineWidth), recuo: parseFloat(e.outlineOffset) }
  })
  expect(anel.estilo).toBe('solid')
  expect(anel.largura).toBe(3)
  expect(anel.recuo).toBe(-3)
  await foto(page, 'escolhas', largura)

  await grupo.getByRole('button', { name: /^Esperança, Sinop/ }).click()
  await expect.poll(() => cenario.mensagens.at(-1)).toBe('Fazenda Esperança de Sinop')
  await expect(grupo.getByRole('button', { name: /^Esperança, Sinop/ })).toHaveAttribute('aria-current', 'true')
  for (const botao of await grupo.getByRole('button').all()) await expect(botao).toBeDisabled()
  await expect(grupo.getByText('Ou responda com o número.')).toHaveCount(0)
  await foto(page, 'escolhas-escolhida', largura)
})

test('proposta nova substitui a anterior em aberto', async ({ page }, info) => {
  const cenario: Cenario = { decisoes: [], mensagens: [] }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, info.project.use.viewport!.width)
  await enviar(page, 'editar primeiro')
  await expect(page.getByRole('region', { name: 'Alteração de cadastro' })).toHaveCount(1)
  await enviar(page, 'longo')
  await expect(page.getByRole('region', { name: 'Remarcação' })).toBeVisible()
  await expect(page.getByText('Substituída por um pedido mais novo.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirmar' })).toHaveCount(1)
})

test('desfazer que o servidor recusa mantém Salvo, mostra o motivo e tira o botão', async ({ page }, info) => {
  const cenario: Cenario = { decisoes: [], mensagens: [], desfazerFalha: true }
  await interceptarApi(page, cenario)
  await abrirAssistente(page, info.project.use.viewport!.width)
  await enviar(page, 'editar a fazenda')
  const cartao = page.getByRole('region', { name: 'Alteração de cadastro' })
  await cartao.getByRole('button', { name: 'Confirmar' }).click()
  await cartao.getByRole('button', { name: 'Desfazer' }).click()
  await expect(cartao.getByRole('alert')).toHaveText('O registro mudou depois da alteração; o desfazer foi cancelado.')
  await expect(cartao.getByText('Fazenda atualizada.')).toBeVisible()
  await expect(cartao.getByText('Salvo', { exact: true })).toBeVisible()
  await expect(cartao.getByRole('button', { name: 'Desfazer' })).toHaveCount(0)
  await expect(cartao.getByRole('link', { name: 'Abrir' })).toBeVisible()
})
