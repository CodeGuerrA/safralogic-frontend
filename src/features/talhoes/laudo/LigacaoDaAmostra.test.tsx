import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { CamadaAnalise, Talhao } from '@/api/tipos'
import { LigacaoDaAmostra } from './LigacaoDaAmostra'
import { ligacaoAGravar, ligacaoInicial } from './ligacao'
import { ehLaudoDeVariasAmostras, rotuloLinha } from './leituraDoLaudo'

const TALHOES: Talhao[] = [
  { id: 1, farmId: 3, name: 'Talhão 01', area: 120.5, crop: 'Soja', soilType: 'x' },
  { id: 2, farmId: 3, name: 'Talhão 02', area: 30, crop: 'Milho', soilType: 'x' },
]

const AMOSTRA: CamadaAnalise = { id: 31, rowIndex: 2, sampleLabel: '122915/19' }

describe('LigacaoDaAmostra', () => {
  /* Laudo enviado do talhão 1: a amostra sem ligação já vem com ele, sem passo a mais. */
  it('amostra sem talhão vem com o talhão do envio; a já ligada mantém a ligação', () => {
    expect(ligacaoInicial(AMOSTRA, 1)).toEqual({ talhao: '1', profundidade: '' })
    expect(
      ligacaoInicial(
        { ...AMOSTRA, fieldId: 2, depthFromCm: 0, depthToCm: 20, depthFromLink: true },
        1,
      ),
    ).toEqual({ talhao: '2', profundidade: '0-20' })
  })

  it('grava só o que mudou do que está no servidor', () => {
    expect(ligacaoAGravar(AMOSTRA, { talhao: '1', profundidade: '0-20' })).toEqual({
      fieldId: 1,
      camada: { de: 0, ate: 20 },
    })
    const ligada: CamadaAnalise = { ...AMOSTRA, fieldId: 1 }
    expect(ligacaoAGravar(ligada, { talhao: '1', profundidade: '' })).toBeNull()
    expect(ligacaoAGravar(ligada, { talhao: '', profundidade: '' })).toEqual({
      fieldId: null,
      camada: null,
    })
  })

  it('diz para onde a amostra vai ao confirmar e avisa quem guarda o estado', async () => {
    const usuario = userEvent.setup()
    const aoMudar = vi.fn()
    renderComProviders(
      <LigacaoDaAmostra
        camada={AMOSTRA}
        talhoes={TALHOES}
        valor={{ talhao: '1', profundidade: '' }}
        aoMudar={aoMudar}
      />,
    )

    expect(screen.getByLabelText('Talhão')).toHaveValue('1')
    expect(
      screen.getByText('Vai para Talhão 01 ao confirmar a leitura.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Salvar ligação' }),
    ).not.toBeInTheDocument()

    await usuario.selectOptions(screen.getByLabelText('Talhão'), '2')
    expect(aoMudar).toHaveBeenCalledWith({ talhao: '2', profundidade: '' })
  })

  /* A profundidade impressa pelo laboratório não se troca: o campo fica travado. */
  it('camada do laudo trava a escolha de profundidade', () => {
    renderComProviders(
      <LigacaoDaAmostra
        camada={{ ...AMOSTRA, depthFromCm: 0, depthToCm: 20 }}
        talhoes={TALHOES}
        valor={{ talhao: '1', profundidade: '' }}
        aoMudar={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Camada amostrada')).toBeDisabled()
    expect(
      screen.getByText('O laudo já informa a profundidade desta amostra.'),
    ).toBeInTheDocument()
  })
})

describe('laudo de várias amostras', () => {
  it('reconhece o laudo do Sul e mantém o número da amostra depois de ligada', () => {
    const sul: CamadaAnalise[] = [
      { id: 1, rowIndex: 0, sampleLabel: '122913/19' },
      { id: 2, rowIndex: 1, sampleLabel: '122914/19' },
    ]
    const cerrado: CamadaAnalise[] = [
      { id: 3, rowIndex: 0, depthFromCm: 0, depthToCm: 20 },
      { id: 4, rowIndex: 1, depthFromCm: 20, depthToCm: 40 },
    ]

    expect(ehLaudoDeVariasAmostras(sul)).toBe(true)
    expect(ehLaudoDeVariasAmostras(cerrado)).toBe(false)
    // Todas ligadas com camada continua sendo laudo de amostras.
    expect(
      ehLaudoDeVariasAmostras(
        sul.map((c) => ({ ...c, depthFromCm: 0, depthToCm: 20, depthFromLink: true })),
      ),
    ).toBe(true)
    expect(
      rotuloLinha({
        id: 1,
        rowIndex: 0,
        sampleLabel: '122913/19',
        depthFromCm: 0,
        depthToCm: 20,
        depthFromLink: true,
      }),
    ).toBe('122913/19, 0–20 cm')
  })
})
