import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { renderComProviders } from '@/test/render'
import { FazendaDetalhePage } from './FazendaDetalhePage'

const navegarMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const real =
    await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...real, useNavigate: () => navegarMock }
})

// LocalizacaoCard (prévia) e LocalizacaoDialog (sempre montado, igual
// FazendaFormDialog) usam mapas react-leaflet por baixo -- sem mock,
// tentariam instanciar um mapa Leaflet de verdade dentro do jsdom em TODOS
// os testes desta pagina, nao so os que abrem o dialogo.
// setView entra no useMap porque a prévia recentraliza por ele.
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { readonly children?: ReactNode }) => (
    <div>{children}</div>
  ),
  TileLayer: () => null,
  Marker: () => null,
  useMap: () => ({ setView: vi.fn(), panTo: vi.fn() }),
  useMapEvents: () => null,
}))

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi(operacoes: unknown[] = []) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'DELETE') {
      return new Response(null, { status: 204 })
    }
    if (url.includes('/operations')) {
      return json(operacoes)
    }
    if (url.includes('/farms')) {
      return json([
        {
          id: 10,
          producerId: 1,
          name: 'Fazenda Boa Vista',
          city: 'Rio Verde',
          state: 'GO',
          fieldCount: 2,
        },
        { id: 12, producerId: 2, name: 'Fazenda Nunes', fieldCount: 0 },
      ])
    }
    if (url.includes('/producers')) {
      return json([
        { id: 1, name: 'João Batista Moreira' },
        { id: 2, name: 'Maria Nunes' },
      ])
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
          farmId: 10,
          identification: 'Talhão 13',
          area: 92,
          currentCrop: null,
          soilType: 'Latossolo',
        },
        {
          id: 200,
          farmId: 12,
          identification: 'De outra fazenda',
          area: 10,
          soilType: 'Arenoso',
        },
      ])
    }
    return json([])
  })
}

function renderComId(id: string, busca = '') {
  return renderComProviders(<FazendaDetalhePage />, {
    initialEntries: [`/fazendas/${id}${busca}`],
    caminhoRota: '/fazendas/:id',
  })
}

describe('FazendaDetalhePage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    navegarMock.mockClear()
  })

  it('mostra de quem é e onde fica, com o link para o produtor e a área no resumo', async () => {
    mockApi()
    renderComId('10')

    expect(
      await screen.findByRole('heading', { name: 'Fazenda Boa Vista' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('De João Batista Moreira, em Rio Verde, GO'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'João Batista Moreira' })).toHaveAttribute(
      'href',
      '/produtores/1',
    )
    const resumo = screen.getByRole('region', { name: 'Resumo da fazenda' })
    expect(resumo).toHaveTextContent('240,5ha')
    expect(resumo).toHaveTextContent('em 2 talhões')
  })

  it('o atrasado pede atenção no resumo e sobe para o topo da lista', async () => {
    mockApi([
      {
        id: 1,
        fieldId: 101,
        type: 'SPRAYING',
        status: 'PENDING',
        date: '2026-01-05',
        time: '06:00:00',
      },
      {
        id: 2,
        fieldId: 100,
        type: 'PLANTING',
        status: 'COMPLETED',
        date: '2026-01-02',
        time: '06:00:00',
      },
    ])
    renderComId('10')

    const resumo = await screen.findByRole('region', { name: 'Resumo da fazenda' })
    expect(await within(resumo).findByText('1 operação atrasada')).toBeInTheDocument()
    expect(within(resumo).getByText('no Talhão 13')).toBeInTheDocument()

    const links = screen.getAllByRole('link', { name: /Talhão 1[23]/ })
    expect(links[0]).toHaveTextContent('Talhão 13')
    expect(screen.getByText('Atrasada, era 05/01/2026')).toBeInTheDocument()
  })

  it('cada talhão é um link para a ficha dele', async () => {
    mockApi()
    renderComId('10')

    expect(await screen.findByRole('link', { name: /Talhão 12/ })).toHaveAttribute(
      'href',
      '/talhoes/100',
    )
  })

  it('"Cadastrar talhão" abre o modal de criação sem seletor de fazenda', async () => {
    mockApi()
    renderComId('10')

    await screen.findByText('Talhão 12')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar talhão' }))

    expect(screen.getByRole('heading', { name: 'Cadastrar talhão' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Fazenda')).not.toBeInTheDocument()
  })

  it('lista só os talhões desta fazenda, não os de outra', async () => {
    mockApi()
    renderComId('10')

    expect(await screen.findByText('Talhão 12')).toBeInTheDocument()
    expect(screen.getByText('Talhão 13')).toBeInTheDocument()
    expect(screen.queryByText('De outra fazenda')).not.toBeInTheDocument()
  })

  it('distingue talhão sem cultura de talhão com cultura', async () => {
    mockApi()
    renderComId('10')

    expect(await screen.findByText('Soja')).toBeInTheDocument()
    expect(screen.getByText('Sem cultura')).toBeInTheDocument()
  })

  it('mostra "fazenda não encontrada" para um id inexistente', async () => {
    mockApi()
    renderComId('999')

    expect(await screen.findByText('Fazenda não encontrada')).toBeInTheDocument()
  })

  it('excluir fazenda confirma e navega para o produtor dono', async () => {
    const fetchMock = mockApi()
    renderComId('10')

    await screen.findByRole('heading', { name: 'Fazenda Boa Vista' })
    await userEvent.click(
      screen.getByRole('button', { name: 'Mais ações de Fazenda Boa Vista' }),
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Excluir fazenda' }),
    )

    const dialog = screen.getByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(navegarMock).toHaveBeenCalledWith('/produtores/1'))
    expect(
      fetchMock.mock.calls.some(
        ([url, chamadaInit]) =>
          String(url).includes('/farms/10') && chamadaInit?.method === 'DELETE',
      ),
    ).toBe(true)
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComId('10')

    expect(
      await screen.findByText('Não deu para carregar a fazenda', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })

  it('sem coordenada, o card de localizacao convida a marcar no mapa', async () => {
    mockApi()
    renderComId('10', '?aba=localizacao')

    await screen.findByRole('heading', { name: 'Fazenda Boa Vista' })
    expect(
      screen.getByText('Esta fazenda ainda não foi localizada no mapa.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /marcar localização/i }),
    ).toBeInTheDocument()
  })

  it('abre o dialogo de localizacao ao clicar em marcar localizacao', async () => {
    mockApi()
    renderComId('10', '?aba=localizacao')

    await screen.findByRole('heading', { name: 'Fazenda Boa Vista' })
    await userEvent.click(screen.getByRole('button', { name: /marcar localização/i }))

    expect(
      screen.getByRole('dialog', { name: /localização da fazenda/i }),
    ).toBeInTheDocument()
  })

  it('com coordenada salva, mostra o valor e o botao diz "Editar localização"', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      if (init?.method === 'DELETE') return new Response(null, { status: 204 })
      if (url.includes('/farms')) {
        return json([
          {
            id: 10,
            producerId: 1,
            name: 'Fazenda Boa Vista',
            city: 'Rio Verde',
            state: 'GO',
            fieldCount: 2,
            latitude: -13.452134,
            longitude: -56.089201,
          },
        ])
      }
      if (url.includes('/producers'))
        return json([{ id: 1, name: 'João Batista Moreira' }])
      return json([])
    })
    renderComId('10', '?aba=localizacao')

    await screen.findByRole('heading', { name: 'Fazenda Boa Vista' })
    expect(screen.getByText('-13.452134, -56.089201')).toBeInTheDocument()
    expect(screen.getByText('Localização definida')).toBeInTheDocument()
    expect(
      await screen.findByRole('img', { name: /prévia da localização/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /editar localização/i }),
    ).toBeInTheDocument()
  })
})
