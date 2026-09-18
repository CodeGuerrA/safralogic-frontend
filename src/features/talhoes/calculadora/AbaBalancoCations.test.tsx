import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { AbaBalancoCations } from './AbaBalancoCations'
import { AMOSTRA_PADRAO } from './schemas'

function respondeSempre(body: unknown, status = 200) {
  return () =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
}

const METODO = {
  code: 'CATION_BALANCE',
  name: 'Balanço de cátions: relações entre bases e participação de Ca, Mg e K na CTC a pH 7,0',
  formula: 'Ca/Mg | Ca/K | Mg/K | (Ca+Mg)/K | %Ca = 100 x Ca/T',
  source:
    'LOPES, A. S.; GUILHERME, L. R. G. Interpretação de análise de solo. ANDA, 2004. (Boletim Técnico, 2).',
  assumptions: ['ADEQUATE é a faixa "Adequado" da fonte'],
}

/*
 * Amostra do exercício do manual (Ca 0,4; Mg 0,1; K 0,05; T 5,75). O backend
 * roda com default-property-inclusion=non_null: value/interpretation/reason
 * nulos NÃO vêm na resposta, então o fixture os omite.
 */
const RESPOSTA_BALANCO = {
  calciumMagnesiumRatio: {
    value: 4.0,
    interpretation: 'ADEQUATE',
    interpretationDescription: 'Dentro da faixa adequada',
    adequateLowerBound: 2,
    adequateUpperBound: 10,
  },
  calciumPotassiumRatio: {
    value: 8.0,
    interpretation: 'BELOW_RANGE',
    interpretationDescription: 'Abaixo da faixa adequada',
    adequateLowerBound: 15,
    adequateUpperBound: 25,
  },
  magnesiumPotassiumRatio: {
    value: 2.0,
    interpretation: 'BELOW_RANGE',
    interpretationDescription: 'Abaixo da faixa adequada',
    adequateLowerBound: 5,
    adequateUpperBound: 15,
  },
  calciumPlusMagnesiumPotassiumRatio: {
    value: 10.0,
    interpretation: 'BELOW_RANGE',
    interpretationDescription: 'Abaixo da faixa adequada',
    adequateLowerBound: 20,
    adequateUpperBound: 30,
  },
  calciumSaturation: {
    value: 7.0,
    interpretation: 'BELOW_RANGE',
    interpretationDescription: 'Abaixo da faixa adequada',
    adequateLowerBound: 60,
    adequateUpperBound: 70,
  },
  magnesiumSaturation: {
    value: 1.7,
    interpretation: 'BELOW_RANGE',
    interpretationDescription: 'Abaixo da faixa adequada',
    adequateLowerBound: 10,
    adequateUpperBound: 20,
  },
  potassiumSaturation: {
    value: 0.9,
    interpretation: 'BELOW_RANGE',
    interpretationDescription: 'Abaixo da faixa adequada',
    adequateLowerBound: 2,
    adequateUpperBound: 5,
  },
  method: METODO,
}

const RESPOSTA_SEM_POTASSIO = {
  ...RESPOSTA_BALANCO,
  calciumPotassiumRatio: {
    adequateLowerBound: 15,
    adequateUpperBound: 25,
    reason: 'Potássio igual a zero na amostra: relação Ca/K indefinida.',
  },
}

async function preencherAmostra(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(screen.getByLabelText('Cálcio (Ca²⁺)'), '0.4')
  await usuario.type(screen.getByLabelText('Magnésio (Mg²⁺)'), '0.1')
  await usuario.type(screen.getByLabelText('Potássio (K⁺)'), '0.05')
  await usuario.type(screen.getByLabelText('Acidez potencial (H+Al)'), '5.2')
}

function renderizar() {
  renderComProviders(
    <AbaBalancoCations
      talhaoId={7}
      amostraInicial={AMOSTRA_PADRAO}
      aoMudarAmostra={vi.fn()}
    />,
  )
}

describe('AbaBalancoCations', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('calcula e mostra cada indicador com a classe, a faixa adequada e o manual', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(respondeSempre(RESPOSTA_BALANCO))

    renderizar()
    await preencherAmostra(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    const caMg = await screen.findByRole('group', { name: 'Relação Ca/Mg' })
    expect(within(caMg).getByText('4,0')).toBeInTheDocument()
    expect(within(caMg).getByText('Adequado')).toBeInTheDocument()
    expect(within(caMg).getByText(/2 a 10/)).toBeInTheDocument()

    const caNaCtc = screen.getByRole('group', { name: 'Ca na CTC' })
    expect(within(caNaCtc).getByText('7,0')).toBeInTheDocument()
    expect(within(caNaCtc).getByText('Abaixo da faixa')).toBeInTheDocument()
    expect(within(caNaCtc).getByText(/60 a 70/)).toBeInTheDocument()

    expect(screen.getByText(/Boletim Técnico, 2/)).toBeInTheDocument()

    const chamouBalanco = fetchMock.mock.calls.some(([url]) =>
      String(url).includes('/agro-calculations/cation-balance'),
    )
    expect(chamouBalanco).toBe(true)
  })

  it('relacao com divisor zero mostra o motivo no lugar do valor', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      respondeSempre(RESPOSTA_SEM_POTASSIO),
    )

    renderizar()
    await preencherAmostra(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    const caK = await screen.findByRole('group', { name: 'Relação Ca/K' })
    expect(
      within(caK).getByText('Potássio igual a zero na amostra: relação Ca/K indefinida.'),
    ).toBeInTheDocument()
    expect(within(caK).queryByText('Abaixo da faixa')).not.toBeInTheDocument()
  })

  it('salvar no talhao grava pelo endpoint do historico do campo', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(respondeSempre(RESPOSTA_BALANCO))

    renderizar()
    await preencherAmostra(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))
    await screen.findByRole('group', { name: 'Relação Ca/Mg' })

    await usuario.click(screen.getByRole('button', { name: /Salvar no talhão/ }))

    await waitFor(() => {
      expect(screen.getByText('Salvo no histórico do talhão.')).toBeInTheDocument()
    })
    const urlSalvamento = String(fetchMock.mock.calls.at(-1)![0])
    expect(urlSalvamento).toContain('/fields/7/agro-calculations/cation-balance')
  })
})
