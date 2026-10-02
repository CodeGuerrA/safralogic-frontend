import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { CamadaAnalise, Talhao } from '@/api/tipos'
import { LigacaoDaAmostra } from './LigacaoDaAmostra'
import { ehLaudoDeVariasAmostras, rotuloLinha } from './leituraDoLaudo'

const TALHOES: Talhao[] = [
  { id: 1, farmId: 3, name: 'Talhão 01', area: 120.5, crop: 'Soja', soilType: 'x' },
  { id: 2, farmId: 3, name: 'Talhão 02', area: 30, crop: 'Milho', soilType: 'x' },
]

const AMOSTRA: CamadaAnalise = { id: 31, rowIndex: 2, sampleLabel: '122915/19' }

describe('LigacaoDaAmostra', () => {
  /* EXT-09: a amostra vai para o talhão escolhido, com a camada que o laudo não trazia. */
  it('liga ao talhão com a camada informada', async () => {
    const usuario = userEvent.setup()
    const aoLigar = vi.fn().mockResolvedValue(undefined)
    renderComProviders(
      <LigacaoDaAmostra camada={AMOSTRA} talhoes={TALHOES} aoLigar={aoLigar} />,
    )

    await usuario.selectOptions(screen.getByLabelText('Talhão'), '2')
    await usuario.selectOptions(screen.getByLabelText('Camada amostrada'), '0-20')
    await usuario.click(screen.getByRole('button', { name: 'Salvar ligação' }))

    await waitFor(() => expect(aoLigar).toHaveBeenCalledWith(2, { de: 0, ate: 20 }))
  })

  /* A profundidade impressa pelo laboratório não se troca: o campo fica travado. */
  it('camada do laudo trava a escolha de profundidade', () => {
    renderComProviders(
      <LigacaoDaAmostra
        camada={{ ...AMOSTRA, depthFromCm: 0, depthToCm: 20 }}
        talhoes={TALHOES}
        aoLigar={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Camada amostrada')).toBeDisabled()
    expect(
      screen.getByText('O laudo já informa a profundidade desta amostra.'),
    ).toBeInTheDocument()
  })

  it('erro do servidor aparece na hora', async () => {
    const usuario = userEvent.setup()
    const { ApiError } = await import('@/api/client')
    const aoLigar = vi
      .fn()
      .mockRejectedValue(new ApiError('O talhão 9 é de outra fazenda', 400))
    renderComProviders(
      <LigacaoDaAmostra camada={AMOSTRA} talhoes={TALHOES} aoLigar={aoLigar} />,
    )

    await usuario.click(screen.getByRole('button', { name: 'Salvar ligação' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('outra fazenda')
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
