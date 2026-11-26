import type { Page } from '@playwright/test'

export interface Problema {
  tipo:
    | 'rolagem-horizontal'
    | 'fora-da-tela'
    | 'cortado'
    | 'sobreposicao'
    | 'coberto-por-fixo'
    | 'alvo-pequeno'
  detalhe: string
}

export interface Inspecao {
  problemas: Problema[]
  /** Contêiner com rolagem horizontal própria (tabela, abas): não é falha, mas o relatório mostra. */
  rolagensInternas: string[]
}

/** Espera o modo demo responder e os esqueletos de carregamento sumirem. */
export async function esperarTelaPronta(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined)
  // Respostas do modo demo ainda a caminho (src/dev/demo.ts); páginas públicas não têm.
  await page
    .waitForFunction(
      () =>
        ((globalThis as typeof globalThis & { __demoPendentes?: number })
          .__demoPendentes ?? 0) === 0,
      undefined,
      { timeout: 10_000 },
    )
    .catch(() => undefined)
  await page
    .waitForFunction(
      () => document.querySelectorAll('.animate-pulse').length === 0,
      undefined,
      {
        timeout: 5_000,
      },
    )
    .catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  await esperarAnimacoes(page)
}

/**
 * As entradas do motion rodam em JS e ignoram o reducedMotion do navegador, e o
 * modo demo responde com 400 ms de latência dentro do fetch (o networkidle não vê).
 * Medir no meio de um fade muda o contraste que o axe calcula, então espera a
 * árvore, a opacidade e o transform ficarem parados por mais que essa latência.
 */
export async function esperarAnimacoes(page: Page) {
  const assinatura = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .map((el) => {
          const e = getComputedStyle(el)
          return `${el.tagName}${e.opacity}${e.transform}`
        })
        .join('|'),
    )
  const INTERVALO = 150
  const PARADO_POR = 5 // 750 ms
  let anterior = ''
  let parado = 0
  for (let i = 0; i < 40 && parado < PARADO_POR; i++) {
    const atual = await assinatura()
    parado = atual === anterior ? parado + 1 : 0
    anterior = atual
    await page.waitForTimeout(INTERVALO)
  }
}

/**
 * Espera as animações finitas da página terminarem (entrada do cartão, troca de cor do botão).
 * As infinitas ficam de fora, senão a espera nunca acaba; a cancelada conta como terminada.
 */
export async function esperarFimDasAnimacoes(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animacao) => animacao.effect?.getTiming().iterations !== Infinity)
        .map((animacao) => animacao.finished.catch(() => null)),
    ),
  )
}

export function inspecionar(page: Page): Promise<Inspecao> {
  return page.evaluate(() => {
    const INTERATIVOS =
      'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=tab], [role=switch], [role=checkbox], [role=combobox], [tabindex]:not([tabindex="-1"])'
    const larguraTela = document.documentElement.clientWidth

    const descrever = (el: Element) => {
      const rotulo =
        el.getAttribute('aria-label') ||
        el.getAttribute('placeholder') ||
        el.getAttribute('name') ||
        el.textContent?.replaceAll(/\s+/g, ' ').trim().slice(0, 40) ||
        ''
      return `<${el.tagName.toLowerCase()}> "${rotulo}"`
    }

    const visivel = (el: Element) => {
      if (el.closest('[aria-hidden="true"], [inert]')) return false
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) return false
      const estilo = getComputedStyle(el)
      return estilo.visibility !== 'hidden' && Number(estilo.opacity) > 0
    }

    const ancestralComRolagemX = (el: Element) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX
        if ((ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth + 1)
          return p
      }
      return null
    }

    const ancestralQueCorta = (el: Element, r: DOMRect) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const estilo = getComputedStyle(p)
        if (estilo.overflowX === 'hidden' || estilo.overflowX === 'clip') {
          const rp = p.getBoundingClientRect()
          if (r.left < rp.left - 1 || r.right > rp.right + 1) return p
        }
      }
      return null
    }

    const problemas: { tipo: string; detalhe: string }[] = []
    const rolagensInternas: string[] = []

    const raiz = document.documentElement
    if (raiz.scrollWidth > raiz.clientWidth + 1) {
      problemas.push({
        tipo: 'rolagem-horizontal',
        detalhe: `página com ${raiz.scrollWidth}px de largura numa tela de ${raiz.clientWidth}px`,
      })
    }
    const main = document.querySelector('main')
    if (main && main.scrollWidth > main.clientWidth + 1) {
      problemas.push({
        tipo: 'rolagem-horizontal',
        detalhe: `área de conteúdo com ${main.scrollWidth}px numa área de ${main.clientWidth}px`,
      })
    }

    for (const el of document.querySelectorAll('*')) {
      if (el === raiz || el === main || el === document.body) continue
      const ox = getComputedStyle(el).overflowX
      if (
        (ox === 'auto' || ox === 'scroll') &&
        el.scrollWidth > el.clientWidth + 1 &&
        visivel(el)
      ) {
        rolagensInternas.push(
          `${descrever(el)} rola ${el.scrollWidth - el.clientWidth}px na horizontal`,
        )
      }
    }

    const interativos = [...document.querySelectorAll(INTERATIVOS)].filter(visivel)

    for (const el of interativos) {
      if (ancestralComRolagemX(el)) continue
      const r = el.getBoundingClientRect()
      if (r.left < -1 || r.right > larguraTela + 1) {
        problemas.push({
          tipo: 'fora-da-tela',
          detalhe: `${descrever(el)} vai de ${Math.round(r.left)} a ${Math.round(r.right)}px (tela: ${larguraTela}px)`,
        })
      } else if (ancestralQueCorta(el, r)) {
        problemas.push({
          tipo: 'cortado',
          detalhe: `${descrever(el)} cortado pelo contêiner`,
        })
      }
    }

    // Abaixo de 1024 px o uso é por toque: todo alvo precisa de 44 × 44 px (método do Carlos).
    if (larguraTela < 1024) {
      for (const el of interativos) {
        const r = el.getBoundingClientRect()
        if (Math.round(r.width) < 44 || Math.round(r.height) < 44) {
          problemas.push({
            tipo: 'alvo-pequeno',
            detalhe: `${descrever(el)} tem ${Math.round(r.width)}×${Math.round(r.height)}px`,
          })
        }
      }
    }

    // Sticky (rodapé com o botão de salvar) se comporta como fixo enquanto se rola.
    const fixo = (el: Element) => {
      for (let p: Element | null = el; p; p = p.parentElement) {
        const posicao = getComputedStyle(p).position
        if (posicao === 'fixed' || posicao === 'sticky') return true
      }
      return false
    }

    const intersecao = (a: Element, b: Element) => {
      const ra = a.getBoundingClientRect()
      const rb = b.getBoundingClientRect()
      const largura = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left)
      const altura = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top)
      return largura > 2 && altura > 2
        ? `${Math.round(largura)}×${Math.round(altura)}px`
        : null
    }

    // Botão dentro do campo (mostrar senha, limpar busca) é sobreposição de propósito.
    const adorno = (a: Element, b: Element) => {
      const campo = a.matches('input, textarea') ? a : b
      const botao = campo === a ? b : a
      if (!campo.matches('input, textarea')) return false
      const rc = campo.getBoundingClientRect()
      const rb = botao.getBoundingClientRect()
      return (
        rb.left >= rc.left &&
        rb.right <= rc.right &&
        rb.top >= rc.top &&
        rb.bottom <= rc.bottom
      )
    }

    const fixos = interativos.filter(fixo)
    const noFluxo = interativos.filter((el) => !fixos.includes(el))

    for (let i = 0; i < noFluxo.length; i++) {
      for (let j = i + 1; j < noFluxo.length; j++) {
        const a = noFluxo[i]!
        const b = noFluxo[j]!
        if (a.contains(b) || b.contains(a) || adorno(a, b)) continue
        const area = intersecao(a, b)
        if (area) {
          problemas.push({
            tipo: 'sobreposicao',
            detalhe: `${descrever(a)} sobrepõe ${descrever(b)} (${area})`,
          })
        }
      }
    }

    // Elemento fixo ou sticky cobrir conteúdo no meio da rolagem é normal;
    // falha é cobrir mesmo no fim da rolagem, quando não há como tirar o controle de baixo.
    if (fixos.length > 0) {
      const rolaveis = [document.scrollingElement, main].filter((e): e is Element => !!e)
      const antes = rolaveis.map((e) => e.scrollTop)
      for (const e of rolaveis) e.scrollTop = e.scrollHeight
      for (const f of fixos) {
        for (const el of noFluxo) {
          const area = intersecao(f, el)
          if (area) {
            problemas.push({
              tipo: 'coberto-por-fixo',
              detalhe: `no fim da rolagem, ${descrever(f)} cobre ${descrever(el)} (${area})`,
            })
          }
        }
      }
      rolaveis.forEach((e, i) => (e.scrollTop = antes[i]!))
    }

    return { problemas, rolagensInternas } as Inspecao
  })
}

/**
 * O shell rola dentro do <main> (h-screen + overflow), então o print de página
 * inteira só pegaria a primeira dobra. Para a evidência, solta a altura antes
 * de fotografar; a inspeção já rodou no layout real.
 */
export async function fotografar(page: Page, caminho: string) {
  // O shell é h-dvh com overflow-hidden e o <main> rola por dentro: cresce a janela até caber o conteúdo todo.
  const extra = await page.evaluate(() => {
    const main = document.querySelector('main')
    return main ? Math.max(0, main.scrollHeight - main.clientHeight) : 0
  })
  const tamanho = page.viewportSize()
  if (tamanho && extra > 0) {
    await page.setViewportSize({ width: tamanho.width, height: tamanho.height + extra })
    await page.waitForTimeout(300)
  }
  await page.screenshot({ path: caminho, fullPage: true, type: 'png' })
}
