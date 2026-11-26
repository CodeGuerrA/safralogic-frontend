import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { FazendasPage } from './FazendasPage'
import {} from '@/test/filtros'

const navegarMock = vi.fn()
const avisoMock = vi.hoisted(() => vi.fn())

vi.mock('sonner', () => ({ toast: { success: avisoMock } }))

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
    if (url.includes('/producers')) {
      return json([
        { id: 1, name: 'João Batista' },
        { id: 2, name: 'Santa Clara Ltda' },
      ])
    }
    if (url.includes('/farms')) {
      return json([
        {
          id: 10,
          producerId: 1,
          name: 'Boa Vista',
          city: 'Rio Verde',
          state: 'GO',
          fieldCount: 2,
        },
        { id: 11, producerId: 2, name: 'Sem Talhao', fieldCount: 0 },
      ])
    }
    if (url.includes('/fields')) {
      return json([
        { id: 100, farmId: 10, identification: 'T1', area: 100.5, soilType: 'Argiloso' },
        { id: 101, farmId: 10, identification: 'T2', area: 49.5, soilType: 'Argiloso' },
      ])
    }
    return json([])
  })
}

describe('FazendasPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
    avisoMock.mockClear()
  })

  it('clicar na linha leva ao detalhe da fazenda', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    await userEvent.click(linha)

    expect(navegarMock).toHaveBeenCalledWith('/fazendas/10')
  })

  it('cruza a fazenda com o nome do produtor', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    expect(within(linha).getByText('João Batista')).toBeInTheDocument()
  })

  it('soma a área dos talhões da fazenda', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    // 100,5 + 49,5 = 150 ha
    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    expect(within(linha).getByText('150 ha')).toBeInTheDocument()
  })

  it('usa o fieldCount do backend, não uma contagem própria', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Boa Vista')).closest('tr')!
    expect(within(linha).getByText('2')).toBeInTheDocument()
  })

  it('diz em palavras o que falta, em vez de traço', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    const linha = (await screen.findByText('Sem Talhao')).closest('tr')!
    expect(within(linha).getByText('Sem cidade')).toBeInTheDocument()
    expect(within(linha).getByText('Sem talhão')).toBeInTheDocument()
  })

  it('tem título, contagem e a fazenda é link para a ficha', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Fazendas' }),
    ).toBeInTheDocument()
    const link = await screen.findByRole('link', { name: 'Sem Talhao' })
    expect(link.getAttribute('href')).toMatch(/^\/fazendas\/\d+$/)
    expect(screen.getByRole('button', { name: 'Cadastrar fazenda' })).toBeInTheDocument()
  })

  it('excluir confirma e avisa "Fazenda excluída"', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<FazendasPage />)

    await usuario.click(await screen.findByRole('button', { name: 'Excluir Sem Talhao' }))
    await usuario.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }),
    )

    await vi.waitFor(() =>
      expect(avisoMock).toHaveBeenCalledWith('Fazenda excluída', {
        description: 'Sem Talhao',
      }),
    )
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<FazendasPage />)

    expect(
      await screen.findByText('Não deu para carregar as fazendas', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })

  it('a fazenda com operação atrasada sobe para o topo, com "1 atrasada"', async () => {
    mockApi([
      {
        id: 1,
        fieldId: 100,
        type: 'LIMING',
        status: 'PENDING',
        date: '2026-01-05',
        time: '06:00:00',
      },
    ])
    renderComProviders(<FazendasPage />)

    expect(await screen.findByText('1 operação atrasada')).toBeInTheDocument()
    expect(screen.getByText('Operações em dia')).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: /Boa Vista|Sem Talhao/ })
    expect(links[0]).toHaveTextContent('Boa Vista')
  })

  it('filtra por produtor e mostra só as fazendas dele', async () => {
    mockApi()
    renderComProviders(<FazendasPage />)
    await screen.findByText('Boa Vista')

    await userEvent.click(screen.getByRole('combobox', { name: /^Produtor:/ }))
    await userEvent.click(await screen.findByRole('option', { name: /Santa Clara Ltda/ }))

    expect(screen.queryByText('Boa Vista')).not.toBeInTheDocument()
    expect(screen.getByText('Sem Talhao')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 de 2 fazendas')).toBeInTheDocument()
  })

  it('"Maior área total" põe a fazenda com mais área primeiro', async () => {
    mockApi()
    renderComProviders(<FazendasPage />, {
      initialEntries: ['/fazendas?ordem=maior-area'],
    })

    await screen.findByText('Boa Vista')
    const links = screen.getAllByRole('link', { name: /Boa Vista|Sem Talhao/ })
    expect(links[0]).toHaveTextContent('Boa Vista')
  })
})
