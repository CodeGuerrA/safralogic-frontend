import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { AbaCalagemSmp } from './AbaCalagemSmp'

/*
 * Mocka `fetch`, não o módulo de recursos: assim o teste exercita também a
 * camada de API. Uma `Response` só pode ser lida uma vez, então cada chamada
 * ganha uma nova instância.
 */
function respondeSempre(body: unknown, status = 200) {
  return () =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
}

const RESPOSTA = {
  smpIndex: '5.7',
  targetPh: '6,0',
  tabulatedDoseTons: '4.8',
  limestonePrnt: '85',
  correctionFactor: '1.18',
  dosePerHectareTons: '5.65',
  totalTons: '282.50',
  method: {
    code: 'LIMING_SMP_INDEX',
    name: 'Necessidade de calagem pelo índice SMP (método oficial do RS e de SC)',
    formula: 'Dose tabelada pelo índice SMP e pelo pH em água desejado (Tabela 6.2)',
    source:
      'COMISSÃO DE QUÍMICA E FERTILIDADE DO SOLO - RS/SC. Manual de adubação e de calagem para os Estados do RS e de SC.',
    assumptions: ['Dose tabelada para calcário com PRNT 100%, corrigida pelo PRNT informado'],
  },
}

describe('AbaCalagemSmp', () => {
  afterEach(() => vi.restoreAllMocks())

  async function preencher(usuario: ReturnType<typeof userEvent.setup>) {
    await usuario.clear(screen.getByLabelText(/Índice SMP/i))
    await usuario.type(screen.getByLabelText(/Índice SMP/i), '5.7')
    await usuario.clear(screen.getByLabelText(/PRNT/i))
    await usuario.type(screen.getByLabelText(/PRNT/i), '85')
  }

  it('calcular_smpValido_mostraADoseEOManualQueASustenta', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre(RESPOSTA))

    renderComProviders(<AbaCalagemSmp ufFazenda="RS" />)
    await preencher(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(await screen.findByText('5,65')).toBeInTheDocument()
    expect(screen.getByText(/Manual de adubação e de calagem/i)).toBeInTheDocument()

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/agro-calculations/liming-smp'),
    )
    expect(chamada).toBeDefined()
    expect(JSON.parse(String(chamada![1]?.body))).toMatchObject({
      smpIndex: 5.7,
      targetPh: 'PH_6_0',
      limestonePrnt: 85,
      stateUf: 'RS',
    })
  })

  it('calcular_semPrnt_naoChamaAApi', async () => {
    const usuario = userEvent.setup()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre(RESPOSTA))

    renderComProviders(<AbaCalagemSmp ufFazenda="RS" />)
    await usuario.clear(screen.getByLabelText(/Índice SMP/i))
    await usuario.type(screen.getByLabelText(/Índice SMP/i), '5.7')
    await usuario.clear(screen.getByLabelText(/PRNT/i))
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/PRNT deve ser maior que zero/i)
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes('liming-smp')),
      ).toBe(false),
    )
  })

  it('metodoForaDaRegiao_mostraOAvisoQueVeioDoBackend', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      respondeSempre({
        ...RESPOSTA,
        regionWarning: 'Nesta região a indicação usual de calcário é pela saturação por bases.',
      }),
    )

    renderComProviders(<AbaCalagemSmp ufFazenda="GO" />)
    await preencher(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/saturação por bases/i)
  })

  /** O agrônomo precisa poder conferir a dose na tabela impressa do manual. */
  it('mostraADoseDaTabelaEOFatorDoPrnt_separados', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre(RESPOSTA))

    renderComProviders(<AbaCalagemSmp ufFazenda="RS" />)
    await preencher(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(await screen.findByText('4,8')).toBeInTheDocument()
    expect(screen.getByText('1,18')).toBeInTheDocument()
  })

  /* Manual RS/SC 2016, p. 71: com SMP acima de 6,3 a tabela pode subestimar a dose. */
  it('soloPoucoTamponado_mostraOAvisoSemTratarComoErro', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      respondeSempre({
        ...RESPOSTA,
        smpIndex: '6.5',
        lowBufferWarning:
          'Índice SMP acima de 6,3: se o solo for arenoso ou pobre em matéria orgânica, a tabela pode subestimar a dose.',
      }),
    )

    renderComProviders(<AbaCalagemSmp ufFazenda="RS" />)
    await preencher(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Calcular' }))

    expect(await screen.findByRole('status')).toHaveTextContent(/pode subestimar a dose/i)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('dicas_seguemOManualDe2016', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre(RESPOSTA))

    renderComProviders(<AbaCalagemSmp ufFazenda="RS" />)

    expect(screen.getByText(/de 4,4 ou menos até 7,1/)).toBeInTheDocument()
    // Tabela 5.3 (p. 75), sinais conferidos no PDF: V ≥ 65% não aplica; teto de 5 t/ha.
    const dicaPlantioDireto = screen.getByText(/¼ da dose indicada para pH 6,0/)
    expect(dicaPlantioDireto).toHaveTextContent(/sem restrição na camada de 10–20 cm/)
    expect(dicaPlantioDireto).toHaveTextContent(/limitada a 5 t\/ha \(PRNT 100%\)/)
    expect(dicaPlantioDireto).toHaveTextContent(/V de 65% ou mais/)
    expect(screen.queryByText(/5,5 em plantio direto/)).not.toBeInTheDocument()
  })

  it('preencheOIndiceSmpVindoDoLaudo', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondeSempre(RESPOSTA))

    renderComProviders(<AbaCalagemSmp ufFazenda="RS" smpDoLaudo={5.7} />)

    expect(screen.getByLabelText(/Índice SMP/i)).toHaveValue(5.7)
  })
})
