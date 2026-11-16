import type { Page } from '@playwright/test'

/**
 * Régua da linha de tabela (Carlos, 16/11/2026): o fundo e o filete da linha em exibição fecham
 * nas mesmas bordas das vizinhas e do cabeçalho, e o botão de ação fica centrado na altura da
 * linha, dentro dela. Tudo em getBoundingClientRect, com 1 px de tolerância.
 */
export interface Falha {
  tabela: number
  linha: number
  regra: string
  detalhe: string
}

export async function medirLinhas(
  page: Page,
): Promise<{ falhas: Falha[]; linhas: number; botoes: number; atuais: number }> {
  return page.evaluate(() => {
    const falhas: Falha[] = []
    let linhas = 0
    let botoes = 0
    let atuais = 0
    const R = (e: Element) => e.getBoundingClientRect()
    document.querySelectorAll('table').forEach((tabela, t) => {
      const corpo = [...tabela.querySelectorAll('tbody tr')].filter(
        (tr) => R(tr).height > 0,
      )
      if (corpo.length === 0) return
      const cabecalho = tabela.querySelector('thead tr')
      const visivelCab = cabecalho && R(cabecalho).height > 0 ? cabecalho : null
      const ref = visivelCab ?? corpo[0]
      if (!ref) return
      const refR = R(ref)
      corpo.forEach((tr, i) => {
        linhas++
        const r = R(tr)
        if (Math.abs(r.left - refR.left) > 1 || Math.abs(r.right - refR.right) > 1)
          falhas.push({
            tabela: t,
            linha: i,
            regra: 'bordas da linha diferem das vizinhas',
            detalhe: `${r.left}-${r.right} contra ${refR.left}-${refR.right}`,
          })
        const atual = tr.getAttribute('aria-current') === 'true'
        if (atual) {
          atuais++
          const fundo = getComputedStyle(tr).backgroundColor
          if (fundo === 'rgba(0, 0, 0, 0)' || fundo === 'transparent')
            falhas.push({
              tabela: t,
              linha: i,
              regra: 'linha em exibição sem fundo',
              detalhe: fundo,
            })
          if (!tr.textContent?.includes('Em exibição'))
            falhas.push({
              tabela: t,
              linha: i,
              regra: 'linha em exibição sem texto de estado',
              detalhe: '',
            })
        }
        tr.querySelectorAll('button, a').forEach((b) => {
          const br = R(b)
          if (br.height === 0) return
          if (b.closest('[data-principal]') || !b.closest('td:last-child')) return
          botoes++
          // No celular a ação desce para baixo do bloco (linha em grade); o centro vertical vale do tablet para cima.
          if (
            innerWidth >= 768 &&
            Math.abs(br.top + br.height / 2 - (r.top + r.height / 2)) > 1
          )
            falhas.push({
              tabela: t,
              linha: i,
              regra: 'botão fora do centro vertical da linha',
              detalhe: `${br.top + br.height / 2} contra ${r.top + r.height / 2}`,
            })
          if (
            br.left < r.left - 1 ||
            br.right > r.right + 1 ||
            br.top < r.top - 1 ||
            br.bottom > r.bottom + 1
          )
            falhas.push({
              tabela: t,
              linha: i,
              regra: 'botão passa da borda da linha',
              detalhe: `${br.left}-${br.right} / ${r.left}-${r.right}`,
            })
        })
      })
    })
    return { falhas, linhas, botoes, atuais }
  })
}
