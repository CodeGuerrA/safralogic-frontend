import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { SeletorAnaliseExtraida } from './SeletorAnaliseExtraida'
import * as recursos from '@/api/recursos'
import type { AnaliseSolo, CamadaAnalise } from '@/api/tipos'

const ANALISE_EXTRAIDA: AnaliseSolo = {
  id: 7, fieldId: 1, fileName: 'laudo.pdf', objectKey: 'k',
  extractionStatus: 'EXTRACTED', labName: 'Lab X', createdAt: '2026-08-27T10:00:00',
}

const ANALISE_PENDENTE: AnaliseSolo = {
  id: 8, fieldId: 1, fileName: 'pendente.pdf', objectKey: 'k2',
  extractionStatus: 'PENDING', createdAt: '2026-08-27T10:00:00',
}

const CAMADA: CamadaAnalise = {
  rowIndex: 0, depthFromCm: 0, depthToCm: 20,
  calcium: 2.5, magnesium: 1.2, potassium: 0.2992,
  aluminum: 0.4, potentialAcidity: 6, clayPercent: 35,
  consistencyStatus: 'OK', maxDivergencePct: 0,
}

describe('SeletorAnaliseExtraida', () => {
  afterEach(() => vi.restoreAllMocks())

  it('naoRenderiza_semAnaliseExtraida_mantemFormularioComoEra', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_PENDENTE])

    const { container } = renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await waitFor(() => expect(container.querySelector('select')).toBeNull())
  })

  it('escolherAnalise_camadaUnica_preencheSemPedirProfundidade', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([CAMADA])
    const aoEscolher = vi.fn()

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={aoEscolher} />,
    )

    const seletor = await screen.findByLabelText(/Preencher a partir de um laudo/i)
    await userEvent.selectOptions(seletor, '7')

    await waitFor(() => expect(aoEscolher).toHaveBeenCalledWith(CAMADA, 'laudo.pdf'))
    expect(await screen.findByText(/Campos preenchidos a partir de/i)).toBeInTheDocument()
  })

  it('escolherAnalise_duasCamadas_pedeProfundidadeAntesDePreencher', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      CAMADA, { ...CAMADA, rowIndex: 1, depthFromCm: 20, depthToCm: 40, potassium: 0.1407 },
    ])
    const aoEscolher = vi.fn()

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={aoEscolher} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    const profundidade = await screen.findByLabelText(/Profundidade/i)
    expect(aoEscolher).not.toHaveBeenCalled()

    await userEvent.selectOptions(profundidade, '1')
    await waitFor(() =>
      expect(aoEscolher).toHaveBeenCalledWith(
        expect.objectContaining({ depthFromCm: 20, potassium: 0.1407 }), 'laudo.pdf'))
  })

  /**
   * Laudo do Sul: linhas são amostras numeradas, sem profundidade. Antes o
   * seletor mostrava "undefined–undefined cm" cinco vezes.
   */
  it('linhaSemProfundidade_mostraORotuloDaAmostra', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      { rowIndex: 0, sampleLabel: '122913/19', calcium: 11.8, potassium: 0.6036 },
      { rowIndex: 1, sampleLabel: '122914/19', calcium: 15.0, potassium: 1.0486 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    expect(await screen.findByRole('option', { name: '122913/19' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '122914/19' })).toBeInTheDocument()
    expect(screen.queryByText(/undefined/i)).not.toBeInTheDocument()
  })

  it('linhaSemProfundidadeNemRotulo_usaAOrdemDaLinha', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      { rowIndex: 0, calcium: 1 }, { rowIndex: 1, calcium: 2 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    expect(await screen.findByRole('option', { name: 'Linha 1' })).toBeInTheDocument()
    expect(screen.queryByText(/undefined/i)).not.toBeInTheDocument()
  })

  it('camadaDivergente_avisaAntesDeCalcular', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      { ...CAMADA, consistencyStatus: 'DIVERGENT', maxDivergencePct: 12.5 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent(/não batem com os que o laudo declara/i)
    expect(aviso).toHaveTextContent(/12.5%/)
  })
})
