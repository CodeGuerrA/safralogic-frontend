import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import {
  UrlAtual,
  escolher,
  opcoesDe,
  primeiraColuna,
  esperarBusca,
  limparFiltros,
} from '@/test/filtros'
import { PainelOperacoes } from './PainelOperacoes'
import { OperacoesSemSafra } from './OperacoesSemSafra'
import { PainelAnaliseSolo } from './PainelAnaliseSolo'
import { PainelCiclo } from './PainelCiclo'
import { ComparativoDeSafras } from './ComparativoDeSafras'
import { OperacoesDaSafraEncerrada, VisitasDaSafraEncerrada } from './SafraEncerrada'
import type { Ciclo } from '@/api/tipos'

// Filtros, ordem e "Limpar filtros" das listas do talhão (hoje é 16/11/2026).

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function operacao(
  id: number,
  type: string,
  status: string,
  date: string,
  cycleId: unknown = '900',
) {
  return { id, fieldId: 100, cycleId, type, status, date, time: '07:00:00', area: 10 }
}

const OPERACOES = [
  operacao(1, 'SPRAYING', 'PENDING', '2026-11-20'),
  operacao(2, 'HARVESTING', 'COMPLETED', '2026-11-05'),
  operacao(3, 'PLANTING', 'PENDING', '2026-10-01'),
]

function mockApi(extra: Record<string, unknown> = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    for (const [trecho, corpo] of Object.entries(extra)) {
      if (url.includes(trecho)) return json(corpo)
    }
    if (url.includes('/operations')) return json(OPERACOES)
    return json([])
  })
}

const cicloAtivo = {
  id: 900,
  fieldId: 100,
  name: 'Safra Soja 2025/26',
  culture: 'Soja',
  startDate: '2025-10-01',
  endDate: null,
  status: 'ACTIVE',
}
const cicloAntigo = {
  id: 901,
  fieldId: 100,
  name: 'Safra Milho 2024',
  culture: 'Milho',
  startDate: '2024-03-01',
  endDate: '2024-09-01',
  status: 'COMPLETED',
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 16, 9, 0))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Operações do talhão', () => {
  it('filtra pela situação, conta "N de M" e limpa', async () => {
    mockApi()
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<PainelOperacoes talhaoId={100} emAba />)
    await screen.findByText('Pulverização')

    await escolher(usuario, /^Situação:/, /Atrasada/)

    expect(primeiraColuna()).toEqual(['Plantio'])
    expect(screen.getByText('Mostrando 1 de 3 operações')).toBeInTheDocument()

    await limparFiltros(usuario)
    expect(primeiraColuna()).toHaveLength(3)
  })

  it('só oferece o que a lista tem: sem Calagem, sem situação que nenhuma tem', async () => {
    mockApi()
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<PainelOperacoes talhaoId={100} emAba />)
    await screen.findByText('Pulverização')

    const tipos = await opcoesDe(usuario, /^Tipo:/)

    expect(tipos.join('|')).toContain('Plantio')
    expect(tipos.join('|')).not.toContain('Calagem')
    // "Qualquer data" mais as três opções fixas que algum item tem.
    expect(await opcoesDe(usuario, /^Período:/)).toHaveLength(4)
  })

  it('o período e a ordem "mais próxima de hoje" valem', async () => {
    mockApi()
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<PainelOperacoes talhaoId={100} emAba />)
    await screen.findByText('Pulverização')

    await escolher(usuario, /^Período:/, /Próximos 30 dias/)
    expect(primeiraColuna()).toEqual(['Pulverização'])
    await limparFiltros(usuario)

    await escolher(usuario, /Ordenar por/, /Mais próxima de hoje/)
    // 20/11 (4 dias), 05/11 (11 dias), 01/10 (46 dias)
    expect(primeiraColuna()).toEqual(['Pulverização', 'Colheita', 'Plantio'])
    await escolher(usuario, /Ordenar por/, /Tipo A–Z/)
    expect(primeiraColuna()).toEqual(['Colheita', 'Plantio', 'Pulverização'])
  })
})

describe('Duas listas na mesma página (aba Operações do talhão)', () => {
  const SEM_SAFRA = [
    operacao(10, 'PLANTING', 'PENDING', '2026-09-01', null),
    operacao(11, 'LIMING', 'COMPLETED', '2026-08-01', null),
  ]

  it('cada lista guarda os filtros com o seu prefixo e uma não mexe na outra', async () => {
    mockApi({ '/operations': [...OPERACOES, ...SEM_SAFRA] })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(
      <>
        <PainelOperacoes talhaoId={100} emAba />
        <OperacoesSemSafra talhaoId={100} />
        <UrlAtual />
      </>,
    )
    await screen.findAllByText('Calagem')

    await escolher(usuario, /^Situação:/, /Atrasada/, 0)

    const url = screen.getByTestId('url').textContent ?? ''
    expect(url).toContain('op-situacao=atrasada')
    expect(url).not.toMatch(/[?&]situacao=/)
    expect(primeiraColuna(0)).toEqual(['Plantio', 'Plantio'])
    // A lista "Sem safra" continua inteira.
    expect(primeiraColuna(1)).toEqual(['Plantio', 'Calagem'])

    await escolher(usuario, /^Tipo:/, /Calagem/, 1)
    expect(screen.getByTestId('url').textContent).toContain('sem-tipo=LIMING')
    expect(primeiraColuna(1)).toEqual(['Calagem'])
    expect(primeiraColuna(0)).toEqual(['Plantio', 'Plantio'])
  })

  it('a busca também é por lista: ?op-q não filtra a outra', async () => {
    mockApi({ '/operations': [...OPERACOES, ...SEM_SAFRA] })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(
      <>
        <PainelOperacoes talhaoId={100} emAba />
        <OperacoesSemSafra talhaoId={100} />
        <UrlAtual />
      </>,
    )
    await screen.findAllByText('Calagem')

    await usuario.type(screen.getAllByRole('searchbox')[0]!, 'Colheita')

    await esperarBusca()

    await esperarBusca()

    expect(screen.getByTestId('url').textContent).toContain('op-q=Colheita')
    expect(primeiraColuna(0)).toEqual(['Colheita'])
    expect(primeiraColuna(1)).toEqual(['Plantio', 'Calagem'])
  })

  it('"Sem safra": filtra pelo tipo e limpa', async () => {
    mockApi({ '/operations': SEM_SAFRA })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<OperacoesSemSafra talhaoId={100} />)
    await screen.findByText('Calagem')

    await escolher(usuario, /^Tipo:/, /Calagem/)
    expect(primeiraColuna()).toEqual(['Calagem'])

    await limparFiltros(usuario)
    expect(primeiraColuna()).toHaveLength(2)
  })
})

describe('Safra encerrada', () => {
  const safra = { ...cicloAntigo } as unknown as Ciclo

  it('operações: sem "Atrasada" (o prazo não corre mais), filtra e limpa', async () => {
    mockApi({
      '/cycles/901/operations': [
        operacao(20, 'PLANTING', 'PENDING', '2024-04-01', '901'),
        operacao(21, 'HARVESTING', 'COMPLETED', '2024-08-01', '901'),
      ],
    })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<OperacoesDaSafraEncerrada safra={safra} />)
    await screen.findByText('Colheita')

    const situacoes = await opcoesDe(usuario, /^Situação:/)
    expect(situacoes.join('|')).not.toContain('Atrasada')

    await escolher(usuario, /^Situação:/, /Finalizada/)
    expect(primeiraColuna()).toEqual(['Colheita'])
    await limparFiltros(usuario)
    expect(primeiraColuna()).toHaveLength(2)
  })

  it('visitas: filtra pela situação e limpa', async () => {
    const visita = (id: number, title: string, status: string) => ({
      id,
      fieldId: 100,
      cycleId: 901,
      title,
      date: '2024-05-10',
      horaInicio: '07:00:00',
      dataFim: null,
      horaFim: null,
      diagnostico: '',
      atividades: '',
      proximasEtapas: '',
      fotos: [],
      status,
      diagnosticItems: [],
      createdAt: '2024-05-10T07:00:00',
      updatedAt: '2024-05-10T07:00:00',
    })
    mockApi({
      '/cycles/901/visits': [
        visita(1, 'Rotina', 'OPEN'),
        visita(2, 'Pragas', 'FINALIZED'),
      ],
    })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<VisitasDaSafraEncerrada safra={safra} />)
    await screen.findByText('Pragas')

    await escolher(usuario, /^Situação:/, /Finalizada/)
    expect(primeiraColuna()).toEqual(['Pragas'])
    await limparFiltros(usuario)
    expect(primeiraColuna()).toHaveLength(2)
  })
})

describe('Laudos', () => {
  const laudo = (id: number, status: string, createdAt: string) => ({
    id,
    fieldId: 100,
    fileName: `laudo-${id}.pdf`,
    objectKey: `k/${id}`,
    extractionStatus: status,
    createdAt,
  })

  it('filtra pela situação da leitura e pelo ano, e limpa', async () => {
    mockApi({
      '/soil-analyses': [
        laudo(1, 'EXTRACTED', '2026-08-10T14:00:00'),
        laudo(2, 'REVIEWED', '2025-08-10T14:00:00'),
      ],
    })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<PainelAnaliseSolo talhaoId={100} emAba />)
    await screen.findByText('laudo-1.pdf')

    await escolher(usuario, /^Situação:/, /Revisada/)
    expect(primeiraColuna()).toEqual(['laudo-2.pdf'])
    await limparFiltros(usuario)

    await escolher(usuario, /^Ano:/, /2026/)
    expect(primeiraColuna()).toEqual(['laudo-1.pdf'])
    expect(screen.getByText('Mostrando 1 de 2 laudos')).toBeInTheDocument()
    await limparFiltros(usuario)
    expect(primeiraColuna()).toHaveLength(2)

    await escolher(usuario, /Ordenar por/, /Mais antigo/)
    expect(primeiraColuna()).toEqual(['laudo-2.pdf', 'laudo-1.pdf'])
  })
})

describe('Safras', () => {
  it('filtra pela cultura e pela situação, e limpa', async () => {
    mockApi({ '/cycles': [cicloAtivo, cicloAntigo] })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<PainelCiclo talhaoId={100} culturaAtual="Soja" emAba />)
    await screen.findByText('Safra Milho 2024')

    await escolher(usuario, /^Cultura:/, /Milho/)
    expect(primeiraColuna()).toEqual(['Safra Milho 2024'])
    expect(screen.getByText('Mostrando 1 de 2 safras')).toBeInTheDocument()
    await limparFiltros(usuario)

    await escolher(usuario, /^Situação:/, /Em andamento/)
    expect(primeiraColuna()).toEqual(['Safra Soja 2025/26'])
    await limparFiltros(usuario)
    expect(primeiraColuna()).toHaveLength(2)

    await escolher(usuario, /Ordenar por/, /Mais antiga/)
    expect(primeiraColuna()).toEqual(['Safra Milho 2024', 'Safra Soja 2025/26'])
  })

  it('o comparativo filtra pela cultura e limpa, com a URL só dele', async () => {
    const resultado = (
      cycleId: number,
      name: string,
      culture: string,
      startDate: string,
    ) => ({
      cycleId,
      name,
      culture,
      startDate,
      endDate: null,
      status: 'COMPLETED',
      totalCost: null,
      operationsWithoutCost: 0,
      areaHectares: null,
      harvestedBags: null,
      salePricePerBag: null,
      costPerHectare: null,
      productivityBagsPerHectare: null,
      costPerBag: null,
      grossRevenue: null,
      operationalProfit: null,
      profitabilityPercent: null,
      breakEvenBagsPerHectare: null,
    })
    mockApi({
      '/cycles/results': [
        resultado(1, 'Soja 25', 'Soja', '2025-10-01'),
        resultado(2, 'Milho 24', 'Milho', '2024-03-01'),
      ],
    })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(
      <>
        <ComparativoDeSafras talhaoId={100} totalDeSafras={2} />
        <UrlAtual />
      </>,
    )
    await screen.findByText('Milho 24')

    await escolher(usuario, /^Cultura:/, /Milho/)
    expect(primeiraColuna()).toEqual(['Milho 24'])
    expect(screen.getByTestId('url').textContent).toContain('comp-cultura=Milho')
    await limparFiltros(usuario)
    expect(primeiraColuna()).toEqual(['Soja 25', 'Milho 24'])
    expect(
      within(screen.getByRole('region', { name: 'Comparar safras' })).getAllByRole('row'),
    ).toHaveLength(3)
  })
})
