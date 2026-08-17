import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { Talhao } from '@/api/tipos'
import { AreaPorCultura } from './AreaPorCultura'
import { agruparPorCultura } from './agrupamento'

function talhao(over: Partial<Talhao> & { id: number }): Talhao {
  return {
    farmId: 10,
    name: `T${over.id}`,
    area: 100,
    crop: 'Soja',
    soilType: 'Argiloso',
    ...over,
  }
}

describe('AreaPorCultura', () => {
  it('soma a área dos talhões que compartilham cultura', () => {
    render(
      <AreaPorCultura
        carregando={false}
        talhoes={[
          talhao({ id: 1, crop: 'Soja', area: 100.5 }),
          talhao({ id: 2, crop: 'Soja', area: 49.5 }),
          talhao({ id: 3, crop: 'Milho', area: 30 }),
        ]}
      />,
    )

    expect(screen.getByText('2 culturas')).toBeInTheDocument()
    expect(screen.getByText('180 ha')).toBeInTheDocument() // total
  })

  it('agrupa talhão sem cultura num balde próprio', () => {
    // null e string em branco caem no MESMO balde
    const grupos = agruparPorCultura([
      talhao({ id: 1, crop: 'Soja', area: 10 }),
      talhao({ id: 2, crop: null, area: 5 }),
      talhao({ id: 3, crop: '   ', area: 5 }),
    ])

    expect(grupos).toEqual([
      { cultura: 'Soja', area: 10 },
      { cultura: 'Sem cultura', area: 10 },
    ])
  })

  it('ordena da maior área para a menor', () => {
    const grupos = agruparPorCultura([
      talhao({ id: 1, crop: 'Milho', area: 30 }),
      talhao({ id: 2, crop: 'Soja', area: 300 }),
      talhao({ id: 3, crop: 'Algodão', area: 100 }),
    ])

    expect(grupos.map((g) => g.cultura)).toEqual(['Soja', 'Algodão', 'Milho'])
  })

  it('convida a cadastrar quando não há talhão', () => {
    render(<AreaPorCultura carregando={false} talhoes={[]} />)
    expect(screen.getByText(/Cadastre talhões/)).toBeInTheDocument()
  })

  it('mostra esqueleto enquanto carrega', () => {
    const { container } = render(<AreaPorCultura carregando talhoes={undefined} />)
    expect(container.querySelector('.pulsa')).not.toBeNull()
  })

  it('escreve "cultura" no singular', () => {
    render(
      <AreaPorCultura carregando={false} talhoes={[talhao({ id: 1, crop: 'Soja' })]} />,
    )
    expect(screen.getByText('1 cultura')).toBeInTheDocument()
  })
})
