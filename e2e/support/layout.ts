import type { Page } from '@playwright/test'

/**
 * Auditoria de layout reutilizável (Carlos, 26/11/2026: "os botões de filtros e outros não estão
 * milimetricamente organizados e alinhados"; "não gosto de algo muito encostado na borda e nem
 * passando"). Lê só getBoundingClientRect, com 1 px de tolerância, e devolve uma lista de falhas
 * escritas em português. Quatro regras, dentro do <main>:
 *
 * 1. alturas-desiguais: controles da mesma faixa (mesmo contêiner flex ou grid, na mesma linha)
 *    com alturas diferentes. Antipadrão 27 de ~/.claude/rules/design.md.
 * 2. larguras-desiguais: ações do mesmo grupo que empilham ou quebram de linha com largura
 *    diferente (o `unevenActions` do financeiro, antipadrão 27).
 * 3. encosta-na-borda / passa-da-borda: o conteúdo de uma caixa (borda + raio) a menos de 12 px
 *    da borda dela, ou além dela. Fica de fora o que sangra de propósito (mapa, imagem, tabela
 *    rolável): só texto e controles contam.
 * 4. recuos-desiguais: filhos da mesma caixa que começam em x diferentes (título, busca, filtros
 *    e tabela têm de abrir na mesma linha).
 *
 * Fonte das regras: ~/ClaudeBrain/principios/frontend-ux-laws.md (proximidade, semelhança, Fitts)
 * e frontend-ui-antipatterns.md. O que for certo por motivo consciente leva
 * `data-layout-ok="motivo"` no elemento (o motivo é obrigatório e aparece no relatório).
 */
export interface FalhaDeLayout {
  regra:
    | 'alturas-desiguais'
    | 'larguras-desiguais'
    | 'controle-orfao'
    | 'encosta-na-borda'
    | 'passa-da-borda'
    | 'recuos-desiguais'
  detalhe: string
}

export const RECUO_MINIMO = 12
const TOLERANCIA = 1

export function auditarLayout(page: Page): Promise<FalhaDeLayout[]> {
  return page.evaluate(
    ({ recuoMinimo, tolerancia }) => {
      const falhas: { regra: string; detalhe: string }[] = []
      const raiz = document.querySelector('main') ?? document.body
      const R = (e: Element) => e.getBoundingClientRect()
      const nome = (e: Element) => {
        const texto =
          e.getAttribute('aria-label') ||
          e.getAttribute('placeholder') ||
          e.textContent?.replaceAll(/\s+/g, ' ').trim().slice(0, 32) ||
          ''
        return `<${e.tagName.toLowerCase()}> "${texto}"`
      }
      const visivel = (e: Element) => {
        if (e.closest('[aria-hidden="true"], [inert], [data-layout-ok]')) return false
        const r = R(e)
        if (r.width < 2 || r.height < 2) return false
        const s = getComputedStyle(e)
        return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0
      }

      // ---------- 1 e 2: controles da mesma faixa ----------
      const CONTROLE =
        'button, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, [role=combobox], a[class*="inline-flex"]'
      const controles = [...raiz.querySelectorAll(CONTROLE)].filter(
        (e) =>
          visivel(e) &&
          !e.matches('[data-principal]') &&
          !e.closest('td, th, [role=tablist], [role=dialog]'),
      )
      const faixaDe = (e: Element) => {
        for (let p = e.parentElement; p && p !== raiz; p = p.parentElement) {
          const d = getComputedStyle(p).display
          if (d.includes('flex') || d.includes('grid')) return p
        }
        return raiz
      }
      const grupos = new Map<Element, Element[]>()
      for (const c of controles) {
        const f = faixaDe(c)
        grupos.set(f, [...(grupos.get(f) ?? []), c])
      }
      const sobrepoeY = (a: DOMRect, b: DOMRect) =>
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) >
        Math.min(a.height, b.height) / 2

      for (const [faixa, itens] of grupos) {
        if (itens.length < 2) continue
        // 1) mesma linha, altura igual
        for (let i = 0; i < itens.length; i++) {
          for (let j = i + 1; j < itens.length; j++) {
            const a = R(itens[i]!)
            const b = R(itens[j]!)
            if (sobrepoeY(a, b) && Math.abs(a.height - b.height) > tolerancia) {
              falhas.push({
                regra: 'alturas-desiguais',
                detalhe: `${nome(itens[i]!)} tem ${Math.round(a.height * 10) / 10} px e ${nome(itens[j]!)} tem ${Math.round(b.height * 10) / 10} px na mesma faixa`,
              })
            }
          }
        }
        // 1b) controle órfão: numa faixa flex que quebrou de linha, um controle sozinho numa linha
        // enquanto outra linha tem vários. (Pilha de uma coluna, com um por linha, é de propósito;
        // a última linha incompleta de uma grade também.)
        if (getComputedStyle(faixa).display.includes('flex')) {
          const linhasDaFaixa: Element[][] = []
          for (const e of itens) {
            const linha = linhasDaFaixa.find((l) => sobrepoeY(R(l[0]!), R(e)))
            if (linha) linha.push(e)
            else linhasDaFaixa.push([e])
          }
          // Resto de uma fileira que quebrou, começando no início da linha, é natural; o que reprova é o
          // controle sozinho e empurrado para longe do início da faixa (o "Ordenar por" órfão à direita).
          const inicioDaFaixa = R(faixa).left
          const orfao = linhasDaFaixa.find(
            (l) => l.length === 1 && R(l[0]!).left > inicioDaFaixa + 8,
          )
          if (
            linhasDaFaixa.length >= 2 &&
            linhasDaFaixa.some((l) => l.length >= 2) &&
            orfao
          ) {
            const sozinho = orfao[0]!
            falhas.push({
              regra: 'controle-orfao',
              detalhe: `${nome(sozinho)} está sozinho numa linha da faixa que quebrou (${linhasDaFaixa.map((l) => l.length).join(' + ')} controles por linha)`,
            })
          }
        }

        // 2) ações do mesmo grupo na mesma coluna (empilhadas): mesma largura e bordas batendo
        const acoes = itens.filter((e) => e.matches('button, a, [role=combobox]'))
        const rs = acoes.map(R)
        const mesmaColuna = (a: DOMRect, b: DOMRect) =>
          Math.min(a.right, b.right) - Math.max(a.left, b.left) >
          Math.max(a.width, b.width) / 2
        // Só vale para o grupo que é uma coluna de verdade (todas empilhadas): fileira que quebra
        // de linha tem largura natural por botão, e o que se mede nela é a altura (regra 1).
        const emColuna =
          rs.length >= 2 &&
          rs.every((a, i) =>
            rs.every((b, j) => i === j || (mesmaColuna(a, b) && !sobrepoeY(a, b))),
          )
        if (emColuna) {
          const ref = rs[0]!
          rs.forEach((r, i) => {
            if (
              Math.abs(r.width - ref.width) > tolerancia ||
              Math.abs(r.left - ref.left) > tolerancia
            ) {
              falhas.push({
                regra: 'larguras-desiguais',
                detalhe: `${nome(acoes[i]!)} (${Math.round(r.width)} px, x=${Math.round(r.left)}) numa coluna de ações onde o primeiro tem ${Math.round(ref.width)} px, x=${Math.round(ref.left)}`,
              })
            }
          })
        }
      }

      // ---------- 3 e 4: conteúdo da caixa ----------
      const INTERATIVO =
        'a, button, input, select, textarea, [role=combobox], [role=tab], summary'
      const caixas = [...raiz.querySelectorAll('*')].filter((e) => {
        if (e.matches(INTERATIVO) || e.closest(INTERATIVO)) return false
        if (e.closest('table, [role=table], [role=tablist], [data-layout-ok]'))
          return false
        if (!visivel(e)) return false
        const s = getComputedStyle(e)
        const r = R(e)
        return (
          parseFloat(s.borderTopWidth) > 0 &&
          parseFloat(s.borderTopLeftRadius) > 0 &&
          r.width >= 240 &&
          r.height >= 60
        )
      })

      const folhas = (caixa: Element) => {
        const itens: { r: DOMRect; bloco: Element; de: Element; centrado: boolean }[] = []
        const SANGRA = 'img, canvas, iframe, video, [class*=leaflet]'
        const adicionar = (r: DOMRect, bloco: Element, de: Element) => {
          if (r.width > 0 && r.height > 0)
            itens.push({
              r,
              bloco,
              de,
              centrado: getComputedStyle(de).textAlign === 'center',
            })
        }
        const lerTexto = (no: Node, bloco: Element, de: Element) => {
          const faixa = document.createRange()
          faixa.selectNodeContents(no)
          for (const bruto of faixa.getClientRects()) {
            // Texto com reticências (truncate) devolve o retângulo do texto inteiro: vale só o que se vê.
            let esq = bruto.left
            let dir = bruto.right
            for (let p: Element | null = de; p && p !== caixa; p = p.parentElement) {
              const ox = getComputedStyle(p).overflowX
              if (ox === 'visible') continue
              const rp = R(p)
              esq = Math.max(esq, rp.left)
              dir = Math.min(dir, rp.right)
            }
            if (dir > esq)
              adicionar(new DOMRect(esq, bruto.top, dir - esq, bruto.height), bloco, de)
          }
        }
        const andar = (e: Element, bloco: Element) => {
          for (const filho of e.childNodes) {
            if (filho.nodeType === Node.TEXT_NODE) {
              if (filho.textContent?.trim()) lerTexto(filho, bloco, e)
              continue
            }
            if (!(filho instanceof Element)) continue
            // Ícone e ladrilho decorativos (aria-hidden) são parte do conteúdo: é onde a linha começa.
            if (filho.getAttribute('aria-hidden') === 'true') {
              const r = R(filho)
              const estilo = getComputedStyle(filho)
              if (
                r.width >= 2 &&
                r.height >= 2 &&
                estilo.display !== 'none' &&
                estilo.visibility !== 'hidden'
              )
                adicionar(r, bloco, filho)
              continue
            }
            if (!visivel(filho)) continue
            if (filho.matches(SANGRA) || filho.closest(SANGRA)) continue
            // as abas rolam e o texto delas tem folga própria dentro do botão: ficam de fora
            if (filho.matches('[role=tablist], [role=tab]')) continue
            if (filho.matches('svg') && !filho.closest(INTERATIVO)) {
              adicionar(R(filho), bloco, filho)
              continue
            }
            if (filho.matches('[data-principal]')) {
              // o link da 1ª coluna tem folga própria de 4 px: vale o texto, não a caixa do link
              andar(filho, bloco)
              continue
            }
            if (filho.matches('button, input, select, textarea, [role=combobox]')) {
              adicionar(R(filho), bloco, filho)
              continue
            }
            andar(filho, bloco)
          }
        }
        // os "blocos" são os filhos do contêiner de conteúdo: desce por invólucros de filho único
        let coluna: Element = caixa
        for (let guarda = 0; guarda < 4; guarda++) {
          const vis = [...coluna.children].filter(visivel)
          if (vis.length !== 1) break
          coluna = vis[0]!
        }
        for (const bloco of [...coluna.children].filter(visivel)) andar(bloco, bloco)
        return itens
      }

      // Faixas que correm pela caixa (a tabela e o filete da barra): ou vão de ponta a ponta de propósito,
      // ou ficam a 12 px da borda. Nada de filete a 4 px da borda, que lê como encostado.
      const faixas = (caixa: Element) =>
        [...caixa.querySelectorAll('table, [data-faixa]')].filter(
          (e) => visivel(e) && !e.closest('[role=dialog]'),
        )

      for (const caixa of caixas) {
        const rc = R(caixa)
        const s = getComputedStyle(caixa)
        const interno = {
          esq: rc.left + parseFloat(s.borderLeftWidth),
          dir: rc.right - parseFloat(s.borderRightWidth),
        }
        const itens = folhas(caixa)
        if (itens.length === 0) continue
        const maisEsq = itens.reduce((m, i) => (i.r.left < m.r.left ? i : m))
        const maisDir = itens.reduce((m, i) => (i.r.right > m.r.right ? i : m))
        const esq = maisEsq.r.left
        const dir = maisDir.r.right
        const recuoEsq = esq - interno.esq
        const recuoDir = interno.dir - dir
        if (recuoEsq < -tolerancia)
          falhas.push({
            regra: 'passa-da-borda',
            detalhe: `conteúdo de ${nome(caixa)} passa ${Math.round(-recuoEsq)} px da borda esquerda (${nome(maisEsq.de)})`,
          })
        else if (recuoEsq < recuoMinimo - tolerancia)
          falhas.push({
            regra: 'encosta-na-borda',
            detalhe: `conteúdo de ${nome(caixa)} a ${Math.round(recuoEsq * 10) / 10} px da borda esquerda (mínimo ${recuoMinimo}) por ${nome(maisEsq.de)}`,
          })
        if (recuoDir < -tolerancia)
          falhas.push({
            regra: 'passa-da-borda',
            detalhe: `conteúdo de ${nome(caixa)} passa ${Math.round(-recuoDir)} px da borda direita (${nome(maisDir.de)})`,
          })
        else if (recuoDir < recuoMinimo - tolerancia)
          falhas.push({
            regra: 'encosta-na-borda',
            detalhe: `conteúdo de ${nome(caixa)} a ${Math.round(recuoDir * 10) / 10} px da borda direita (mínimo ${recuoMinimo}) por ${nome(maisDir.de)}`,
          })

        for (const f of faixas(caixa)) {
          const rf = R(f)
          const aEsq = rf.left - interno.esq
          const aDir = interno.dir - rf.right
          const deAPonta = Math.abs(aEsq) <= tolerancia && Math.abs(aDir) <= tolerancia
          if (deAPonta) continue
          if (aEsq < recuoMinimo - tolerancia || aDir < recuoMinimo - tolerancia)
            falhas.push({
              regra: 'encosta-na-borda',
              detalhe: `${nome(f)} em ${nome(caixa)} fica a ${Math.round(aEsq * 10) / 10} px (esquerda) e ${Math.round(aDir * 10) / 10} px (direita) da borda, nem de ponta a ponta nem a ${recuoMinimo} px`,
            })
        }

        // 4) cada bloco abre na mesma linha (os centralizados e estreitos, como o estado vazio, ficam de fora)
        const porBloco = new Map<Element, { esq: number; dir: number }>()
        for (const { r, bloco } of itens) {
          const a = porBloco.get(bloco)
          porBloco.set(bloco, {
            esq: Math.min(a?.esq ?? Infinity, r.left),
            dir: Math.max(a?.dir ?? -Infinity, r.right),
          })
        }
        const largura = interno.dir - interno.esq
        const blocosY = new Map<Element, { topo: number; fim: number }>()
        for (const { r, bloco } of itens) {
          const a = blocosY.get(bloco)
          blocosY.set(bloco, {
            topo: Math.min(a?.topo ?? Infinity, r.top),
            fim: Math.max(a?.fim ?? -Infinity, r.bottom),
          })
        }
        // blocos lado a lado (colunas de uma grade) não se comparam: só os que empilham
        const empilhado = (b: Element) => {
          const y = blocosY.get(b)!
          return [...blocosY].every(
            ([o, z]) => o === b || Math.min(y.fim, z.fim) - Math.max(y.topo, z.topo) <= 2,
          )
        }
        // só vale o bloco em que TODO o texto é centralizado (estado vazio); uma célula centrada não isenta a tabela
        const centralizados = new Set(
          [...porBloco.keys()].filter((b) =>
            itens.filter((i) => i.bloco === b).every((i) => i.centrado),
          ),
        )
        const alinhados = [...porBloco].filter(([b, m]) => {
          if (!empilhado(b)) return false
          // texto centralizado (estado vazio) e bloco encostado à direita (barra de ações) têm outra regra
          if (centralizados.has(b)) return false
          if (m.esq > interno.esq + (interno.dir - interno.esq) / 2) return false
          const centrado =
            Math.abs(m.esq - interno.esq - (interno.dir - m.dir)) <= 2 * tolerancia
          return !(centrado && m.dir - m.esq < largura * 0.7)
        })
        if (alinhados.length >= 2) {
          const lefts = alinhados.map(([, m]) => m.esq)
          const min = Math.min(...lefts)
          const max = Math.max(...lefts)
          if (max - min > tolerancia) {
            const detalhe = alinhados
              .map(
                ([b, m]) =>
                  `${nome(b)} em ${Math.round((m.esq - interno.esq) * 10) / 10}`,
              )
              .join('; ')
            falhas.push({
              regra: 'recuos-desiguais',
              detalhe: `em ${nome(caixa)}, recuos à esquerda diferentes (px): ${detalhe}`,
            })
          }
        }
      }
      return falhas
    },
    { recuoMinimo: RECUO_MINIMO, tolerancia: TOLERANCIA },
  ) as Promise<FalhaDeLayout[]>
}
