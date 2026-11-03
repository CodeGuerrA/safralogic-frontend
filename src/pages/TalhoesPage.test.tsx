import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { TalhoesPage } from './TalhoesPage'

const navegarMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const real =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...real, useNavigate: () => navegarMock }
})

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi(operacoes: unknown[] = []) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/operations')) return json(operacoes)
    if (url.includes('/producers')) return json([{ id: 1, name: 'João Batista' }])
    if (url.includes('/farms')) {
      return json([{ id: 10, producerId: 1, name: 'Boa Vista', fieldCount: 2 }])
    }
    if (url.includes('/fields')) {
      return json([
        {
          id: 100,
          farmId: 10,
          identification: 'Talhão 12',
          area: 148.5,
          currentCrop: 'Soja',
          soilType: 'Latossolo',
        },
        {
          id: 101,
          farmId: 999, // fazenda inexistente, de propósito
          identification: 'Órfão',
          area: 10,
          currentCrop: null,
          soilType: 'Arenoso',
        },
      ])
    }
    return json([])
  })
}

describe('TalhoesPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
  })

  it('clicar na linha leva ao detalhe do talhão', async () => {
    mockApi()
    renderComProviders(<TalhoesPage />)

    const linha = (await screen.findByText('Talhão 12')).closest('tr')!
    await userEvent.click(linha)

    expect(navegarMock).toHaveBeenCalledWith('/talhoes/100')
  })

  it('"Cadastrar talhão" abre o modal de criação', async () => {
    mockApi()
    renderComProviders(<TalhoesPage />)

    await screen.findByText('Talhão 12')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar talhão' }))

    expect(screen.getByRole('heading', { name: 'Cadastrar talhão' })).toBeInTheDocument()
  })

  it('faz o join de dois níveis: talhão → fazenda → produtor', async () => {
    mockApi()
    renderComProviders(<TalhoesPage />)

    const linha = (await screen.findByText('Talhão 12')).closest('tr')!
    expect(within(linha).getByText('Boa Vista')).toBeInTheDocument()
    expect(within(linha).getByText('João Batista')).toBeInTheDocument()
  })

  it('não quebra com talhão apontando para fazenda inexistente', async () => {
    mockApi()
    renderComProviders(<TalhoesPage />)

    const linha = (await screen.findByText('Órfão')).closest('tr')!
    expect(within(linha).getAllByText('—').length).toBe(2) // fazenda e produtor
  })

  it('distingue talhão sem cultura de talhão com cultura', async () => {
    mockApi()
    renderComProviders(<TalhoesPage />)

    expect(await screen.findByText('Soja')).toBeInTheDocument()
    expect(screen.getByText('Sem cultura')).toBeInTheDocument()
  })

  it('soma a área total no resumo, em formato brasileiro', async () => {
    mockApi()
    renderComProviders(<TalhoesPage />)

    // 148,5 + 10 = 158,5 ha
    expect(await screen.findByText(/158,5 ha no total/)).toBeInTheDocument()
  })

  it('escreve "talhão" no singular', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/fields')) {
        return json([
          { id: 1, farmId: 10, identification: 'Único', area: 5, soilType: 'Arenoso' },
        ])
      }
      return json([])
    })
    renderComProviders(<TalhoesPage />)

    expect(await screen.findByText(/^1 talhão, /)).toBeInTheDocument()
  })

  it('o talhão com operação atrasada sobe para o topo, com o atraso escrito', async () => {
    mockApi([
      {
        id: 1,
        fieldId: 101,
        type: 'LIMING',
        status: 'PENDING',
        date: '2026-01-05',
        time: '06:00:00',
      },
    ])
    renderComProviders(<TalhoesPage />)

    expect(await screen.findByText('Atrasada, era 05/01/2026')).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: /Talhão 12|Órfão/ })
    expect(links[0]).toHaveTextContent('Órfão')
  })
})
