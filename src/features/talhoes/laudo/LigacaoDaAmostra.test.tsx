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

  it('mostra o talhão e a camada em linhas, sem perguntar e sem campos abertos', () => {
    renderComProviders(
      <LigacaoDaAmostra
        camada={AMOSTRA}
        talhoes={TALHOES}
        valor={{ talhao: '1', profundidade: '' }}
        aoMudar={vi.fn()}
      />,
    )

    expect(screen.queryByText('De qual talhão é esta amostra?')).not.toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(screen.getByText('Talhão', { selector: 'dt' })).toBeInTheDocument()
    expect(screen.getByText('Talhão 01', { selector: 'dd' })).toBeInTheDocument()
    expect(screen.getByText('Camada', { selector: 'dt' })).toBeInTheDocument()
    expect(screen.getByText('Não informada', { selector: 'dd' })).toBeInTheDocument()
    const alterar = screen.getByRole('button', { name: 'Alterar' })
    expect(alterar).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('sem talhão, diz que a amostra fica fora dos cálculos', () => {
    renderComProviders(
      <LigacaoDaAmostra
        camada={AMOSTRA}
        talhoes={TALHOES}
        valor={{ talhao: '', profundidade: '' }}
        aoMudar={vi.fn()}
      />,
    )

    expect(screen.getByText('Sem ligação, fora dos cálculos')).toBeInTheDocument()
  })

  it('Alterar abre os dois campos pelo teclado e Fechar recolhe', async () => {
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

    const alterar = screen.getByRole('button', { name: 'Alterar' })
    alterar.focus()
    await usuario.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByRole('combobox', { name: 'Talhão' })).toHaveValue('1')
    expect(screen.getByRole('combobox', { name: 'Camada amostrada' })).toBeEnabled()

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Talhão' }), '2')
    expect(aoMudar).toHaveBeenCalledWith({ talhao: '2', profundidade: '' })

    screen.getByRole('button', { name: 'Fechar' }).focus()
    await usuario.keyboard(' ')
    expect(screen.getByRole('button', { name: 'Alterar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('diz para onde a amostra vai quando a escolha difere da gravada', () => {
    renderComProviders(
      <LigacaoDaAmostra
        camada={AMOSTRA}
        talhoes={TALHOES}
        valor={{ talhao: '2', profundidade: '0-20' }}
        aoMudar={vi.fn()}
      />,
    )

    expect(screen.getByText('Talhão 02', { selector: 'dd' })).toBeInTheDocument()
    expect(screen.getByText('0 a 20 cm', { selector: 'dd' })).toBeInTheDocument()
    expect(
      screen.getByText('Vai para Talhão 02 ao confirmar a leitura.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Alterar' })).toHaveAccessibleDescription(
      'Vai para Talhão 02 ao confirmar a leitura.',
    )
  })

  it('amostra ligada sem mudança não mostra situação', () => {
    renderComProviders(
      <LigacaoDaAmostra
        camada={{ ...AMOSTRA, fieldId: 1 }}
        talhoes={TALHOES}
        valor={{ talhao: '1', profundidade: '' }}
        aoMudar={vi.fn()}
      />,
    )

    expect(screen.queryByText(/ao confirmar a leitura/)).not.toBeInTheDocument()
  })

  /* A profundidade impressa pelo laboratório não se troca: nem aparece a linha da camada. */
  it('camada do laudo some a linha e o campo da camada', async () => {
    const usuario = userEvent.setup()
    renderComProviders(
      <LigacaoDaAmostra
        camada={{ ...AMOSTRA, depthFromCm: 0, depthToCm: 20 }}
        talhoes={TALHOES}
        valor={{ talhao: '1', profundidade: '' }}
        aoMudar={vi.fn()}
      />,
    )

    expect(screen.queryByText('Camada', { selector: 'dt' })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Alterar' }))
    expect(screen.getByRole('combobox', { name: 'Talhão' })).toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: 'Camada amostrada' }),
    ).not.toBeInTheDocument()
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
