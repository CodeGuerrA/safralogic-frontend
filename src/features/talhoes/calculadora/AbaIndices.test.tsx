import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { AbaIndices } from './AbaIndices'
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
  code: 'SOIL_FERTILITY_INDICES',
  name: 'Índices do complexo sortivo (SB, CTC efetiva, CTC total, V%, m% e PST)',
  formula: 'SB = Ca + Mg + K + Na | PST = 100 x Na/T',
  source: 'EMBRAPA SOLOS. Manual de Métodos de Análise de Solo. 3. ed. Brasília, 2017.',
  assumptions: ['PST sobre a CTC potencial (T); sem sódio no laudo, não é calculada'],
}

/* Sódio informado: o backend devolve PST e a classe junto dos demais índices. */
const RESPOSTA_COM_SODIO = {
  sumOfBases: '3.50',
  effectiveCec: '3.90',
  totalCec: '7.50',
  baseSaturation: '46.7',
  aluminumSaturation: '10.3',
  aluminumSaturationClass: 'LOW',
  aluminumSaturationDescription: 'Baixo (pouco prejudicial)',
  sodiumSaturation: '6.7',
  sodiumSaturationClass: 'ATTENTION',
  sodiumSaturationDescription: 'Atenção: sódio elevado, acompanhar a área',
  method: METODO,
}

/* Sem sódio: default-property-inclusion=non_null omite os três campos da PST. */
const RESPOSTA_SEM_SODIO = {
  sumOfBases: '3.00',
  totalCec: '7.00',
  baseSaturation: '42.9',
  method: METODO,
}

async function calcular(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(screen.getByLabelText('Cálcio (Ca²⁺)'), '2')
  await usuario.type(screen.getByLabelText('Magnésio (Mg²⁺)'), '0.8')
  await usuario.type(screen.getByLabelText('Potássio (K⁺)'), '0.2')
  await usuario.type(screen.getByLabelText('Acidez potencial (H+Al)'), '4')
  await usuario.click(screen.getByRole('button', { name: 'Calcular' }))
}

function renderizar() {
  renderComProviders(
    <AbaIndices talhaoId={7} amostraInicial={AMOSTRA_PADRAO} aoMudarAmostra={vi.fn()} />,
  )
}

describe('AbaIndices', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mostra a PST com a interpretacao quando o laudo traz sodio', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre(RESPOSTA_COM_SODIO))

    renderizar()
    await calcular(usuario)

    const pst = await screen.findByRole('group', { name: 'Saturação por sódio (PST)' })
    expect(within(pst).getByText('6,7')).toBeInTheDocument()
    expect(
      screen.getByText(/Atenção: sódio elevado, acompanhar a área/),
    ).toBeInTheDocument()
  })

  it('sem sodio no laudo explica a ausencia em vez de mostrar zero', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre(RESPOSTA_SEM_SODIO))

    renderizar()
    await calcular(usuario)

    const pst = await screen.findByRole('group', { name: 'Saturação por sódio (PST)' })
    expect(within(pst).getByText('exige o sódio no laudo')).toBeInTheDocument()
    expect(within(pst).queryByText('0,0')).not.toBeInTheDocument()
  })
})
