import type { Page } from '@playwright/test'
import type {
  AvaliacaoZarc,
  CicloDaJanela,
  CulturaDaJanela,
  JanelaPlantio,
  PlanoDePlantio,
  RiscoZarc,
} from '../src/api/tipos'

/*
 * Dados do ZARC no pior caso, para a suíte de responsividade das telas novas: duas culturas,
 * quatro grupos de cultivar (um com nome longo), portaria com nome longo sem espaço, município
 * comprido e nível de manejo assumido. Os formatos são os de src/api/tipos.ts.
 */

function decendios(trechos: readonly [number, number, RiscoZarc][]): RiscoZarc[] {
  const riscos = new Array<RiscoZarc>(36).fill(0)
  for (const [de, ate, risco] of trechos) {
    for (let d = de; d <= ate; d++) riscos[d - 1] = risco
  }
  return riscos
}

const PORTARIA_DA_SOJA = 'Port.398_de_11-11-2026_retificada_pela_Port.412_de_20-11-2026'
const PORTARIA_DO_MILHO =
  'Port.SEPOL_DEAGRO_MAPA_n_401_de_03-12-2026_Zoneamento_Milho_Segunda_Safra'

const GRUPO_LONGO = 'Grupo III, ciclo tardio de mais de 130 dias até a colheita'

const SOJA_I: CicloDaJanela = {
  cycleCode: 20,
  cycleLabel: 'Grupo I',
  decendios: decendios([
    [28, 30, 20],
    [31, 33, 30],
  ]),
}
const SOJA_II: CicloDaJanela = {
  cycleCode: 21,
  cycleLabel: 'Grupo II',
  decendios: decendios([[29, 33, 40]]),
}
const MILHO_I: CicloDaJanela = {
  cycleCode: 31,
  cycleLabel: 'Grupo I',
  decendios: decendios([
    [3, 6, 20],
    [7, 8, 30],
  ]),
}
const MILHO_LONGO: CicloDaJanela = {
  cycleCode: 32,
  cycleLabel: GRUPO_LONGO,
  decendios: decendios([[3, 8, 40]]),
}

const SOJA: CulturaDaJanela = {
  crop: 'Soja',
  safra: '2026/2027',
  ordinance: PORTARIA_DA_SOJA,
  soilGroup: { code: 15, label: 'AD5' },
  cycles: [SOJA_I, SOJA_II],
}
const MILHO: CulturaDaJanela = {
  crop: 'Milho 2ª Safra',
  safra: '2026/2027',
  ordinance: PORTARIA_DO_MILHO,
  soilGroup: { code: 15, label: 'AD5' },
  cycles: [MILHO_I, MILHO_LONGO],
}

/** Decêndio (1 a 36) de uma data ISO, na convenção do sistema: dec1 é de 1 a 10 de janeiro. */
export function decendioDe(iso: string): number {
  const [, mes, dia] = iso.split('-').map(Number) as [number, number, number]
  return (mes - 1) * 3 + Math.min(3, Math.ceil(dia / 10))
}

function culturaDoGrupo(codigo: number) {
  for (const cultura of [SOJA, MILHO]) {
    const ciclo = cultura.cycles.find((c) => c.cycleCode === codigo)
    if (ciclo) return { cultura, ciclo }
  }
  return null
}

/** O veredito que o servidor daria: dentro da janela quando o decêndio tem risco, senão fora. */
export function avaliacaoDe(data: string, codigo: number): AvaliacaoZarc {
  const achado = culturaDoGrupo(codigo)
  const decendio = decendioDe(data)
  const risco = achado?.ciclo.decendios[decendio - 1] ?? 0
  return {
    status: risco > 0 ? 'IN_WINDOW' : 'OUT_OF_WINDOW',
    decendio,
    riskPercent: risco,
    ordinance: achado?.cultura.ordinance ?? null,
    safra: '2026/2027',
    cultivarCycleCode: codigo,
    management: 'SEQUEIRO',
    managementLevel: 1,
    managementLevelAssumed: true,
    reason: null,
  }
}

export const PLANO_DENTRO = { cultivarCycleCode: 21, plannedPlantingDate: '2026-11-15' }
export const PLANO_FORA = { cultivarCycleCode: 32, plannedPlantingDate: '2026-07-05' }

export function planoDe(
  base: { cultivarCycleCode: number; plannedPlantingDate: string },
  cycleId = 3,
): PlanoDePlantio {
  return {
    cycleId,
    cultivarCycleCode: base.cultivarCycleCode,
    plannedPlantingDate: base.plannedPlantingDate,
    evaluation: avaliacaoDe(base.plannedPlantingDate, base.cultivarCycleCode),
  }
}

export function janelaDoPiorCaso(plano?: PlanoDePlantio): JanelaPlantio {
  return {
    status: 'AVAILABLE',
    cropText: 'Soja',
    municipality: {
      ibgeCode: 3170206,
      name: 'Santa Cruz de Minas do Vale do Rio Grande',
      uf: 'MG',
    },
    soilSource: 'LAB_REPORT',
    crops: [SOJA, MILHO],
    soilOptions: [
      { code: 13, label: 'AD3' },
      { code: 15, label: 'AD5' },
    ],
    profile: { management: 'SEQUEIRO', managementLevel: null, saved: false },
    managementOptions: ['SEQUEIRO', 'IRRIGADO'],
    managementLevels: [1, 2, 3, 4],
    ...(plano ? { plan: plano } : {}),
  }
}

const TALHAO_LONGO =
  'Talhão Norte, beira do córrego, junto à divisa com a Fazenda Santa Luzia do Norte'
const FAZENDA_LONGA = 'Fazenda Santa Clara do Oeste e Anexos Reunidos'

/**
 * As rotas do ZARC e o talhão e a fazenda de nome longo, por cima da API simulada de apiSimulada.ts
 * (a rota registrada por último vale primeiro; o que não é daqui segue para a anterior).
 */
export async function simularZarc(page: Page, janela: JanelaPlantio) {
  const json = (corpo: unknown) => ({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(corpo),
  })
  await page.route('**/api/v1/**', async (rota) => {
    const requisicao = rota.request()
    const url = new URL(requisicao.url())
    const caminho = url.pathname.replace('/api/v1', '')
    const metodo = requisicao.method()

    if (metodo === 'GET' && caminho === '/fields/100/planting-window') {
      return rota.fulfill(json(janela))
    }
    if (metodo === 'GET' && caminho === '/fields/100/planting-window/evaluation') {
      const data = url.searchParams.get('date') ?? ''
      const codigo = Number(url.searchParams.get('cultivarCycleCode'))
      return rota.fulfill(json(avaliacaoDe(data, codigo)))
    }
    if (metodo === 'PUT' && caminho === '/fields/100/zarc-profile') {
      return rota.fulfill(json(janela.profile))
    }
    if (metodo === 'PUT' && /^\/cycles\/\d+\/planting-plan$/.test(caminho)) {
      const corpo = requisicao.postDataJSON() as {
        cultivarCycleCode: number
        plannedPlantingDate: string
      }
      return rota.fulfill(json(planoDe(corpo)))
    }
    if (metodo === 'GET' && caminho === '/fields/100') {
      return rota.fulfill(
        json({
          id: 100,
          farmId: 10,
          identification: TALHAO_LONGO,
          area: 148.5,
          currentCrop: 'Soja',
          soilType: 'Latossolo',
        }),
      )
    }
    if (metodo === 'GET' && caminho === '/fields') {
      return rota.fulfill(
        json([
          {
            id: 100,
            farmId: 10,
            identification: TALHAO_LONGO,
            area: 148.5,
            currentCrop: 'Soja',
            soilType: 'Latossolo',
          },
        ]),
      )
    }
    if (metodo === 'GET' && caminho.startsWith('/farms')) {
      return rota.fulfill(
        json([
          {
            id: 10,
            producerId: 1,
            name: FAZENDA_LONGA,
            city: 'Santa Cruz de Minas do Vale do Rio Grande',
            state: 'MG',
            fieldCount: 1,
          },
        ]),
      )
    }
    return rota.fallback()
  })
}

export interface Achado {
  tipo:
    | 'rolagem-horizontal'
    | 'fora-da-tela'
    | 'cortado'
    | 'alvo-pequeno'
    | 'sobreposicao'
    | 'texto-fora-da-tela'
    | 'texto-cortado'
    | 'janela-maior-que-a-tela'
  detalhe: string
}

export interface Medida {
  achados: Achado[]
  /** Texto com reticências num seletor (combobox): não falha, mas o relatório mostra. */
  reticencias: string[]
}

/**
 * Régua do Carlos dentro de um trecho da tela (a região da janela de plantio, o diálogo): nenhum
 * elemento interativo ou texto além da borda ou cortado, nenhum par de caixas sobrepostas, alvos de
 * 44 px abaixo de 1024 px. Complementa o `inspecionar` (e2e/inspecao.ts), que dentro de diálogo fixo
 * não compara os controles entre si e na ficha precisa tolerar os achados antigos fora do ZARC.
 * O alvo de caixa de seleção e de rádio é o rótulo que as envolve, que é onde o dedo toca.
 */
export function medirTrecho(page: Page, seletor: string): Promise<Medida> {
  return page.evaluate((seletorDaRaiz) => {
    const raiz = document.querySelector(seletorDaRaiz)
    const achados: { tipo: string; detalhe: string }[] = []
    const reticencias: string[] = []
    if (!raiz) {
      return {
        achados: [
          { tipo: 'cortado', detalhe: `trecho ${seletorDaRaiz} não está na tela` },
        ],
        reticencias,
      }
    }
    const INTERATIVOS =
      'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=tab], [role=switch], [role=checkbox], [role=combobox], [tabindex]:not([tabindex="-1"])'
    const larguraTela = document.documentElement.clientWidth
    const alturaTela = document.documentElement.clientHeight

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
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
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

    const doc = document.documentElement
    if (doc.scrollWidth > doc.clientWidth + 1) {
      achados.push({
        tipo: 'rolagem-horizontal',
        detalhe: `página com ${doc.scrollWidth}px de largura numa tela de ${doc.clientWidth}px`,
      })
    }
    const main = document.querySelector('main')
    if (main && main.scrollWidth > main.clientWidth + 1) {
      achados.push({
        tipo: 'rolagem-horizontal',
        detalhe: `área de conteúdo com ${main.scrollWidth}px numa área de ${main.clientWidth}px`,
      })
    }

    // O diálogo inteiro cabe na tela, nas duas direções.
    if (raiz.getAttribute('role') === 'dialog') {
      const r = raiz.getBoundingClientRect()
      if (
        r.left < -1 ||
        r.right > larguraTela + 1 ||
        r.top < -1 ||
        r.bottom > alturaTela + 1
      ) {
        achados.push({
          tipo: 'janela-maior-que-a-tela',
          detalhe: `diálogo de ${Math.round(r.left)} a ${Math.round(r.right)} por ${Math.round(r.top)} a ${Math.round(r.bottom)} numa tela de ${larguraTela}×${alturaTela}px`,
        })
      }
    }

    const interativos = [raiz, ...raiz.querySelectorAll('*')]
      .filter((el) => el.matches(INTERATIVOS))
      .filter(visivel)

    for (const el of interativos) {
      if (ancestralComRolagemX(el)) continue
      const r = el.getBoundingClientRect()
      if (r.left < -1 || r.right > larguraTela + 1) {
        achados.push({
          tipo: 'fora-da-tela',
          detalhe: `${descrever(el)} vai de ${Math.round(r.left)} a ${Math.round(r.right)}px (tela: ${larguraTela}px)`,
        })
      } else if (ancestralQueCorta(el, r)) {
        achados.push({
          tipo: 'cortado',
          detalhe: `${descrever(el)} cortado pelo contêiner`,
        })
      }
    }

    if (larguraTela < 1024) {
      for (const el of interativos) {
        const caixaDeMarcar = el.matches('input[type=checkbox], input[type=radio]')
        const alvo = caixaDeMarcar ? (el.closest('label') ?? el) : el
        const r = alvo.getBoundingClientRect()
        if (Math.round(r.width) < 44 || Math.round(r.height) < 44) {
          achados.push({
            tipo: 'alvo-pequeno',
            detalhe: `${descrever(alvo)} tem ${Math.round(r.width)}×${Math.round(r.height)}px`,
          })
        }
      }
    }

    // Texto: além da borda da tela, cortado por overflow ou por reticências.
    const comTexto = [raiz, ...raiz.querySelectorAll('*')].filter((el) => {
      if (!visivel(el)) return false
      return [...el.childNodes].some(
        (no) => no.nodeType === Node.TEXT_NODE && (no.textContent ?? '').trim() !== '',
      )
    })
    for (const el of comTexto) {
      if (ancestralComRolagemX(el)) continue
      const faixa = document.createRange()
      faixa.selectNodeContents(el)
      const r = faixa.getBoundingClientRect()
      if (r.left < -1 || r.right > larguraTela + 1) {
        achados.push({
          tipo: 'texto-fora-da-tela',
          detalhe: `${descrever(el)} vai de ${Math.round(r.left)} a ${Math.round(r.right)}px (tela: ${larguraTela}px)`,
        })
      }
      const estilo = getComputedStyle(el)
      const corta = ['hidden', 'clip'].includes(estilo.overflowX)
      if (corta && el.scrollWidth > el.clientWidth + 1) {
        const mensagem = `${descrever(el)} com ${el.scrollWidth}px de texto numa caixa de ${el.clientWidth}px`
        if (el.closest('[role=combobox]')) reticencias.push(mensagem)
        else achados.push({ tipo: 'texto-cortado', detalhe: mensagem })
      }
      // Texto que passa da caixa do pai que corta (sem ser o próprio elemento).
      const quemCorta = ancestralQueCorta(el, r)
      if (quemCorta && !el.closest('[role=combobox]')) {
        achados.push({
          tipo: 'texto-cortado',
          detalhe: `${descrever(el)} passa da caixa que o corta`,
        })
      }
    }

    // Sobreposição entre quem tem texto e quem se toca (o que está dentro do outro não conta).
    // O que está rolado para fora da área visível do diálogo não está na tela: só vale a parte visível,
    // salvo entre dois elementos da mesma área rolável, que se comparam pela posição no conteúdo.
    const areaRolavel = (el: Element) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const oy = getComputedStyle(p).overflowY
        if (oy === 'auto' || oy === 'scroll') return p
      }
      return null
    }
    const parteVisivel = (el: Element) => {
      const r = el.getBoundingClientRect()
      let { left, right, top, bottom } = r
      for (let p = el.parentElement; p; p = p.parentElement) {
        const estilo = getComputedStyle(p)
        if (['auto', 'scroll', 'hidden', 'clip'].includes(estilo.overflowY)) {
          const rp = p.getBoundingClientRect()
          top = Math.max(top, rp.top)
          bottom = Math.min(bottom, rp.bottom)
        }
        if (['auto', 'scroll', 'hidden', 'clip'].includes(estilo.overflowX)) {
          const rp = p.getBoundingClientRect()
          left = Math.max(left, rp.left)
          right = Math.min(right, rp.right)
        }
      }
      return { left, right, top, bottom }
    }
    const caixas = [...new Set([...interativos, ...comTexto])]
    for (let i = 0; i < caixas.length; i++) {
      for (let j = i + 1; j < caixas.length; j++) {
        const a = caixas[i]!
        const b = caixas[j]!
        if (a.contains(b) || b.contains(a)) continue
        if (ancestralComRolagemX(a) || ancestralComRolagemX(b)) continue
        const mesmaArea = areaRolavel(a) === areaRolavel(b)
        const ra = mesmaArea ? a.getBoundingClientRect() : parteVisivel(a)
        const rb = mesmaArea ? b.getBoundingClientRect() : parteVisivel(b)
        const largura = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left)
        const altura = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top)
        if (largura > 2 && altura > 2) {
          achados.push({
            tipo: 'sobreposicao',
            detalhe: `${descrever(a)} sobrepõe ${descrever(b)} (${Math.round(largura)}×${Math.round(altura)}px)`,
          })
        }
      }
    }

    return { achados, reticencias } as {
      achados: { tipo: Achado['tipo']; detalhe: string }[]
      reticencias: string[]
    }
  }, seletor)
}

const ARQUIVO_LONGO =
  'LAUDO_ANALISE_DE_SOLO_FAZENDA_SANTA_CLARA_DO_OESTE_TALHAO_NORTE_CAMADA_0_20_E_20_40_VERSAO_FINAL_2026.pdf'

/**
 * A janela do pior caso com o laudo de onde saiu cada dado do solo: a classe AD vem de um laudo com
 * nome de arquivo longo sem espaço, a argila de outro sem data. Com `mesmoLaudo`, os dois vêm do mesmo.
 */
export function janelaComFontesDiferentes({ mesmoLaudo = false } = {}): JanelaPlantio {
  return {
    ...janelaDoPiorCaso(),
    availableWaterSource: {
      soilAnalysisId: 5,
      fileName: ARQUIVO_LONGO,
      reportDate: '2026-03-12',
    },
    claySource: mesmoLaudo
      ? { soilAnalysisId: 5, fileName: ARQUIVO_LONGO, reportDate: '2026-03-12' }
      : {
          soilAnalysisId: 6,
          fileName: ARQUIVO_LONGO.replace('NORTE', 'SUL'),
          reportDate: null,
        },
  }
}

const TALHAO_MUITO_LONGO =
  'Talhão Sul, encosta da serra, junto à nascente do Ribeirão das Pedras Grandes e Matas Ciliares'

/** Laudo do Sul: cinco amostras sem profundidade, com número de amostra longo, para um laudo de nome longo. */
export function laudoDeCincoAmostras({ arquivoLongo = false } = {}) {
  const analise = {
    id: 1,
    fieldId: 100,
    fileName: arquivoLongo ? ARQUIVO_LONGO : 'Laudo_Gleba_Sul_2026.pdf',
    objectKey: 'laudos/1.pdf',
    extractionStatus: 'EXTRACTED',
    labName: 'Laboratório de Análises Agronômicas do Vale do Rio Grande do Sul Ltda',
    createdAt: '2026-11-10T14:30:00',
    samplesNeedLink: true,
  }
  const camadas = [1, 2, 3, 4, 5].map((n) => ({
    id: 10 + n,
    rowIndex: n - 1,
    sampleLabel: `12291${n}/26 - Gleba ${n} do Córrego Fundo`,
    calcium: 4.2 + n / 10,
    magnesium: 1.8,
    potassium: 0.31,
    aluminum: 0.1,
    potentialAcidity: 4.5,
    clayPercent: 32,
    phWater: 5.6,
    pageNumber: 1,
    sourceRowLabel: `122913/${n}`,
    consistencyStatus: 'CONSISTENT',
    outOfRangeValues: [],
    editedFields: [],
    readings: [],
  }))
  const talhoes = [
    { id: 100, name: TALHAO_LONGO },
    { id: 101, name: TALHAO_MUITO_LONGO },
    { id: 102, name: 'Talhão 13' },
  ].map((t) => ({
    id: t.id,
    farmId: 10,
    identification: t.name,
    area: 120,
    currentCrop: 'Soja',
    soilType: 'Latossolo',
  }))
  return { analise, camadas, talhoes }
}

/** As rotas da revisão do laudo e os talhões da fazenda de nome longo, por cima da API simulada. */
export async function simularLaudo(
  page: Page,
  laudo: ReturnType<typeof laudoDeCincoAmostras>,
) {
  const json = (corpo: unknown) => ({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(corpo),
  })
  await page.route('**/api/v1/**', async (rota) => {
    const caminho = new URL(rota.request().url()).pathname.replace('/api/v1', '')
    if (rota.request().method() !== 'GET') return rota.fallback()
    if (caminho === '/soil-analyses/1') return rota.fulfill(json(laudo.analise))
    if (caminho === '/soil-analyses/1/layers') return rota.fulfill(json(laudo.camadas))
    if (caminho === '/fields') return rota.fulfill(json(laudo.talhoes))
    if (/^\/soil-analyses\/1\/layers\/\d+\/interpretation$/.test(caminho)) {
      return rota.fulfill(json({ region: 'MG', manual: null, attributes: [] }))
    }
    if (caminho.startsWith('/soil-analyses/pdf/')) {
      return rota.fulfill({ status: 404, contentType: 'application/json', body: '{}' })
    }
    return rota.fallback()
  })
}
