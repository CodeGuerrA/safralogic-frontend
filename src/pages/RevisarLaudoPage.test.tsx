import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import * as recursos from '@/api/recursos'
import type { CamadaAnalise } from '@/api/tipos'
import { RevisarLaudoPage } from './RevisarLaudoPage'

vi.mock('@/api/recursos')
const api = vi.mocked(recursos)

/**
 * Laudo com K impresso em mg/dm³ (78) e Al em mmolc/dm³ lido com a vírgula
 * perdida (150 em vez de 15). O backend gravou K em cmolc (78 / 391,0 = 0,1995)
 * e acusou o m% divergente — é o que a revisão existe para resolver.
 */
const CAMADA: CamadaAnalise = {
  id: 10,
  rowIndex: 0,
  depthFromCm: 0,
  depthToCm: 20,
  calcium: 0.4,
  magnesium: 0.1,
  potassium: 0.1995,
  aluminum: 15,
  potentialAcidity: 5.2,
  consistencyStatus: 'DIVERGENT',
  indexChecks: [
    {
      index: 'ALUMINUM_SATURATION',
      calculated: 96.3,
      declared: 73.2,
      divergencePct: 31.6,
      status: 'DIVERGENT',
    },
  ],
  outOfRangeValues: [],
  editedFields: [],
  readings: [
    { field: 'CALCIUM', value: 4, unit: 'MMOLC_DM3' },
    { field: 'MAGNESIUM', value: 1, unit: 'MMOLC_DM3' },
    { field: 'POTASSIUM', value: 78, unit: 'MG_DM3' },
    { field: 'ALUMINUM', value: 150, unit: 'MMOLC_DM3' },
    { field: 'POTENTIAL_ACIDITY', value: 52, unit: 'MMOLC_DM3' },
  ],
}

function abrir() {
  return renderComProviders(<RevisarLaudoPage />, {
    initialEntries: ['/talhoes/7/laudos/5/revisar'],
    caminhoRota: '/talhoes/:id/laudos/:laudoId/revisar',
  })
}

describe('revisão da leitura do laudo', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.listarTalhoes.mockResolvedValue([
      {
        id: 7,
        farmId: 3,
        name: 'Talhão Norte',
        area: 12.5,
        crop: 'Soja',
        soilType: 'Argiloso',
      },
    ])
    api.listarFazendas.mockResolvedValue([
      {
        id: 3,
        producerId: 1,
        name: 'Fazenda Boa Vista',
        city: 'Rio Verde',
        state: 'GO',
        fieldCount: 1,
        latitude: null,
        longitude: null,
      },
    ])
    api.buscarAnaliseSolo.mockResolvedValue({
      id: 5,
      fieldId: 7,
      fileName: 'laudo-anda.pdf',
      objectKey: 'k',
      extractionStatus: 'EXTRACTED',
      labName: 'Lab X',
      createdAt: '2026-09-28T10:00:00',
    })
    api.listarCamadasAnalise.mockResolvedValue([CAMADA])
    api.baixarPdfAnaliseSolo.mockResolvedValue(new Blob(['pdf']))
  })

  it('mostra o teor como o laudo imprime, com o valor que entra no cálculo', async () => {
    abrir()

    const potassio = await screen.findByLabelText(/Potássio/)
    expect(potassio).toHaveValue('78')
    expect(screen.getByLabelText('Unidade de potássio no laudo')).toHaveValue('MG_DM3')
    expect(
      screen.getByText('Entra no cálculo como 0,1995 cmolc/dm³.'),
    ).toBeInTheDocument()

    const conferencia = screen.getByRole('table')
    expect(within(conferencia).getByText('Não bate')).toBeInTheDocument()
    expect(
      within(conferencia).getByText(/Releia o alumínio trocável/),
    ).toBeInTheDocument()
  })

  it('salva só o que mudou, na unidade do laudo, e mostra a conferência nova', async () => {
    const usuario = userEvent.setup()
    api.revisarCamada.mockResolvedValue({
      ...CAMADA,
      aluminum: 1.5,
      consistencyStatus: 'OK',
      indexChecks: [
        {
          index: 'ALUMINUM_SATURATION',
          calculated: 73.2,
          declared: 73.2,
          divergencePct: 0,
          status: 'OK',
        },
      ],
      readings: CAMADA.readings!.map((l) =>
        l.field === 'ALUMINUM' ? { ...l, value: 15 } : l,
      ),
      editedFields: [
        {
          field: 'ALUMINUM',
          originalValue: 15,
          originalReadingValue: 150,
          originalReadingUnit: 'MMOLC_DM3',
        },
      ],
    })
    abrir()

    const aluminio = await screen.findByLabelText(/Alumínio/)
    await usuario.clear(aluminio)
    await usuario.type(aluminio, '15')
    expect(screen.getByText('1 teor alterado nesta camada.')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Salvar correções' }))

    expect(api.revisarCamada).toHaveBeenCalledWith(
      5,
      10,
      { ALUMINUM: '15' },
      { ALUMINUM: 'MMOLC_DM3' },
    )
    expect(
      await screen.findByText(
        'Correções salvas. A conferência abaixo já usa os novos valores.',
      ),
    ).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('Confere')).toBeInTheDocument()
    expect(screen.getByText('150 mmolc/dm³')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Voltar ao lido/ })).toBeInTheDocument()
  })

  it('sem mudança, confirma a leitura como está (corpo vazio)', async () => {
    const usuario = userEvent.setup()
    api.revisarCamada.mockResolvedValue(CAMADA)
    abrir()

    await usuario.click(await screen.findByRole('button', { name: 'Confirmar leitura' }))

    expect(api.revisarCamada).toHaveBeenCalledWith(5, 10, {}, {})
    expect(await screen.findByText('Leitura confirmada como está.')).toBeInTheDocument()
  })

  /* Laudo de várias amostras enviado do talhão 7: confirmar a leitura já liga a amostra a ele. */
  it('confirmar a leitura liga a amostra ao talhão do envio no mesmo clique', async () => {
    const usuario = userEvent.setup()
    const semProfundidade = { depthFromCm: undefined, depthToCm: undefined }
    const primeira: CamadaAnalise = {
      ...CAMADA,
      ...semProfundidade,
      id: 31,
      rowIndex: 0,
      sampleLabel: '122913/19',
    }
    const segunda: CamadaAnalise = {
      ...CAMADA,
      ...semProfundidade,
      id: 32,
      rowIndex: 1,
      sampleLabel: '122914/19',
    }
    api.listarCamadasAnalise.mockResolvedValue([primeira, segunda])
    api.ligarAmostraAoTalhao.mockResolvedValue({ ...primeira, fieldId: 7 })
    api.revisarCamada.mockResolvedValue({ ...primeira, fieldId: 7 })
    abrir()

    expect(await screen.findByRole('button', { name: 'Alterar' })).toBeInTheDocument()
    expect(screen.getByText('Talhão Norte', { selector: 'dd' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Confirmar leitura' }))

    expect(api.ligarAmostraAoTalhao).toHaveBeenCalledWith(5, 31, {
      fieldId: 7,
      depthFromCm: null,
      depthToCm: null,
    })
    expect(api.revisarCamada).toHaveBeenCalledWith(5, 31, {}, {})
    expect(await screen.findByText('Leitura confirmada como está.')).toBeInTheDocument()
  })

  describe('aviso de laudo com várias amostras', () => {
    const AVISO = 'Este laudo tem 5 amostras. Confira se cada uma é deste talhão.'

    function cincoAmostras() {
      const lista: CamadaAnalise[] = Array.from({ length: 5 }, (_, i) => ({
        ...CAMADA,
        depthFromCm: undefined,
        depthToCm: undefined,
        id: 40 + i,
        rowIndex: i,
        sampleLabel: `Amostra ${i + 1}`,
      }))
      api.listarCamadasAnalise.mockResolvedValue(lista)
    }

    function laudo() {
      api.buscarAnaliseSolo.mockResolvedValue({
        id: 5,
        fieldId: 7,
        fileName: 'laudo-anda.pdf',
        objectKey: 'k',
        extractionStatus: 'EXTRACTED',
        labName: 'Lab X',
        createdAt: '2026-09-28T10:00:00',
      })
    }

    it('aparece uma vez no laudo de várias amostras sem profundidade', async () => {
      cincoAmostras()
      laudo()
      abrir()

      expect(await screen.findAllByText(AVISO)).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'Alterar' })).toBeInTheDocument()
    })

    it('não aparece nas camadas de uma amostra só, com a profundidade impressa', async () => {
      api.listarCamadasAnalise.mockResolvedValue([
        { ...CAMADA, id: 50, rowIndex: 0, depthFromCm: 0, depthToCm: 20 },
        { ...CAMADA, id: 51, rowIndex: 1, depthFromCm: 20, depthToCm: 40 },
      ])
      laudo()
      abrir()

      expect(await screen.findByText(/Confira cada teor com o PDF/)).toBeInTheDocument()
      expect(screen.queryByText(/Confira se cada uma é deste talhão/)).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Alterar' })).not.toBeInTheDocument()
    })
  })

  it('texto que não é número não vai para o backend', async () => {
    const usuario = userEvent.setup()
    abrir()

    const potassio = await screen.findByLabelText(/Potássio/)
    await usuario.clear(potassio)
    await usuario.type(potassio, '7,8,1')
    await usuario.click(screen.getByRole('button', { name: 'Salvar correções' }))

    expect(api.revisarCamada).not.toHaveBeenCalled()
    expect(
      screen.getByText('Use só números, com vírgula para os decimais.'),
    ).toBeInTheDocument()
  })

  it('laudo ainda em leitura explica em vez de mostrar campos vazios', async () => {
    api.buscarAnaliseSolo.mockResolvedValue({
      id: 5,
      fieldId: 7,
      fileName: 'laudo-anda.pdf',
      objectKey: 'k',
      extractionStatus: 'PENDING',
      createdAt: '2026-09-28T10:00:00',
    })
    abrir()

    expect(
      await screen.findByText('A IA ainda está lendo este laudo'),
    ).toBeInTheDocument()
    expect(api.listarCamadasAnalise).not.toHaveBeenCalled()
  })
})
