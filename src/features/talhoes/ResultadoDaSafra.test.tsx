import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Ciclo } from '@/api/tipos'
import { ResultadoDaSafra } from './ResultadoDaSafra'

const safra: Ciclo = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
}

const resultado = (extra: Record<string, unknown> = {}) => ({
  cycleId: 1,
  name: safra.name,
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
  totalCost: 18400.5,
  operationsWithoutCost: 0,
  areaHectares: 120.5,
  harvestedBags: null,
  salePricePerBag: null,
  costPerHectare: 152.7,
  productivityBagsPerHectare: null,
  costPerBag: null,
  grossRevenue: null,
  operationalProfit: null,
  profitabilityPercent: null,
  breakEvenBagsPerHectare: null,
  expectedSalePricePerBag: null,
  breakEvenPriceSource: null,
  ...extra,
})

function mockApi(r: unknown) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    async () =>
      new Response(JSON.stringify(r), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  )
}

function abrir(somenteLeitura = false) {
  renderComProviders(
    <ResultadoDaSafra
      safra={safra}
      somenteLeitura={somenteLeitura}
      aoLancarColheita={vi.fn()}
    />,
  )
}

describe('ResultadoDaSafra, preço esperado', () => {
  afterEach(() => vi.restoreAllMocks())

  it('sem nenhum preço, a pendência abre o diálogo do preço esperado', async () => {
    mockApi(resultado())
    abrir()
    const usuario = userEvent.setup()

    expect(
      await screen.findByText('Informe o preço esperado da saca'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Dá o ponto de equilíbrio antes da colheita.'),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Informar preço esperado' }))

    expect(
      await screen.findByRole('dialog', { name: 'Informar preço esperado' }),
    ).toBeInTheDocument()
  })

  it('com o preço esperado, a linha do ponto de equilíbrio diz de onde veio o preço', async () => {
    mockApi(
      resultado({
        expectedSalePricePerBag: 120,
        breakEvenBagsPerHectare: 1.27,
        breakEvenPriceSource: 'EXPECTED',
      }),
    )
    abrir()

    expect(await screen.findByText('1,27 sc/ha')).toBeInTheDocument()
    expect(screen.getByText('com o preço esperado de R$ 120,00')).toBeInTheDocument()
    expect(screen.queryByText('Informe o preço esperado da saca')).not.toBeInTheDocument()
    // Dá para alterar o preço esperado (e, no diálogo, apagar).
    expect(screen.getByRole('button', { name: 'Alterar preço' })).toBeInTheDocument()
  })

  it('com o preço da colheita, diz que o equilíbrio usou o da colheita e esconde o esperado', async () => {
    mockApi(
      resultado({
        harvestedBags: 7230,
        salePricePerBag: 118.5,
        expectedSalePricePerBag: 120,
        breakEvenBagsPerHectare: 1.29,
        breakEvenPriceSource: 'HARVEST',
      }),
    )
    abrir()

    expect(await screen.findByText('com o preço da colheita')).toBeInTheDocument()
    expect(screen.queryByText(/preço esperado de/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Alterar preço' }),
    ).not.toBeInTheDocument()
  })

  it('safra encerrada mostra o preço esperado sem a ação de alterar', async () => {
    mockApi(
      resultado({
        status: 'COMPLETED',
        expectedSalePricePerBag: 120,
        breakEvenBagsPerHectare: 1.27,
        breakEvenPriceSource: 'EXPECTED',
      }),
    )
    abrir(true)

    expect(
      await screen.findByText('com o preço esperado de R$ 120,00'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Alterar preço' }),
    ).not.toBeInTheDocument()
  })
})
