import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

const TALHOES = [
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
]

const PREVISAO = {
  farmId: 10,
  availability: 'AVAILABLE',
  fetchedAt: '2026-11-16T14:30:00Z',
  reason: null,
  days: Array.from({ length: 16 }, (_, i) => ({
    date: `2026-11-${String(17 + i).padStart(2, '0')}`,
    windSpeedKmh: 12,
    precipitationMm: 2.5,
    precipitationProbabilityPercent: 60,
    humidityPercent: 78,
    maxTemperatureCelsius: 29,
    minTemperatureCelsius: 18,
  })),
}

function mockApi(
  operacoes: unknown[] = [],
  {
    talhoes = TALHOES,
    recusarExclusao,
  }: { talhoes?: unknown[]; recusarExclusao?: string } = {},
) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (init?.method === 'DELETE') {
      if (recusarExclusao) {
        return new Response(
          JSON.stringify({ status: 409, error: 'Conflict', messages: [recusarExclusao] }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(null, { status: 204 })
    }
    if (url.includes('/operations')) {
      return json(operacoes)
    }
    if (url.includes('/weather/farms/')) {
      return json(PREVISAO)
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
      return json(talhoes)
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

  it('mostra a caixa "Previsão do tempo" com a atribuição ao Open-Meteo', async () => {
    mockApi()
    renderComId('10')

    const tabela = await screen.findByRole('table', { name: /Previsão do tempo/ })
    expect(within(tabela).getAllByRole('row').length).toBeGreaterThan(16)
    expect(
      screen.getByRole('columnheader', { name: 'Dias 8 a 16: menos confiável' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open-Meteo' })).toHaveAttribute(
      'href',
      'https://open-meteo.com',
    )
  })

  it('mostra os dados da fazenda na caixa, um por linha, com o link para o produtor', async () => {
    mockApi()
    renderComId('10')

    expect(
      await screen.findByRole('heading', { name: 'Fazenda Boa Vista' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Área total').nextSibling).toHaveTextContent('240,5 ha')
    expect(screen.getByText('Talhões', { selector: 'dt' }).nextSibling).toHaveTextContent(
      '2',
    )
    expect(screen.getByText('Local').nextSibling).toHaveTextContent('Rio Verde, GO')
    // Na trilha e na linha de dados.
    const links = screen.getAllByRole('link', { name: 'João Batista Moreira' })
    expect(links).toHaveLength(2)
    links.forEach((link) => expect(link).toHaveAttribute('href', '/produtores/1'))
    // O que pede ação mora na ficha do talhão: nada de caixa de atenção nem de abas aqui.
    expect(
      screen.queryByRole('region', { name: 'Resumo da fazenda' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Remarcar/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })

  describe('com operação atrasada', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 0, 15, 12, 0))
    })
    afterEach(() => vi.useRealTimers())

    const atrasada = {
      id: 1,
      fieldId: 101,
      type: 'SPRAYING',
      status: 'PENDING',
      date: '2026-01-05',
      time: '06:00:00',
    }

    it('escreve "2 atrasadas" na linha do talhão e leva o talhão para o topo da lista', async () => {
      mockApi([
        atrasada,
        { ...atrasada, id: 3, date: '2026-01-06' },
        { ...atrasada, id: 2, fieldId: 100, type: 'PLANTING', status: 'COMPLETED' },
      ])
      renderComId('10')

      expect(await screen.findByText('2 atrasadas')).toBeInTheDocument()
      const linhas = screen.getAllByRole('row').slice(1) as [HTMLElement, HTMLElement]
      expect(within(linhas[0]).getByText('Talhão 13')).toBeInTheDocument()
      expect(within(linhas[0]).getByText('2 atrasadas')).toBeInTheDocument()
      // O outro talhão não tem nada pendente.
      expect(within(linhas[1]).getByText('Sem operação')).toBeInTheDocument()
    })

    it('diz "Em dia" quando há operação pendente e nenhuma atrasada', async () => {
      mockApi([{ ...atrasada, date: '2026-01-20' }])
      renderComId('10')

      await screen.findAllByText('Talhão 13')
      const linha = screen
        .getAllByRole('row')
        .find((r) => r.textContent?.includes('Talhão 13'))
      expect(within(linha as HTMLElement).getByText('Em dia')).toBeInTheDocument()
    })
  })

  it('cada talhão é um link para a ficha dele, uma vez só', async () => {
    mockApi()
    renderComId('10')

    // Só a linha da lista: a área e a situação não se repetem numa divisão à parte.
    const links = await screen.findAllByRole('link', { name: /Talhão 12/ })
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', '/talhoes/100')
  })

  it('"Cadastrar talhão" abre o modal de criação sem seletor de fazenda', async () => {
    mockApi()
    renderComId('10')

    await screen.findAllByText('Talhão 12')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar talhão' }))

    expect(screen.getByRole('heading', { name: 'Cadastrar talhão' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Fazenda')).not.toBeInTheDocument()
  })

  it('fazenda sem talhão mostra um único vazio e um único "Cadastrar talhão"', async () => {
    mockApi([], { talhoes: [TALHOES[2]] })
    renderComId('10')

    expect(await screen.findByText('Nenhum talhão nesta fazenda')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Cadastrar/ })).toHaveLength(1)
    expect(screen.getAllByText(/ainda não tem talhões|Nenhum talhão/)).toHaveLength(1)
    expect(screen.queryByText('Em dia')).not.toBeInTheDocument()
    // E o botão ainda abre o cadastro.
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar talhão' }))
    expect(screen.getByRole('heading', { name: 'Cadastrar talhão' })).toBeInTheDocument()
  })

  it('lista só os talhões desta fazenda, não os de outra', async () => {
    mockApi()
    renderComId('10')

    expect((await screen.findAllByText('Talhão 12')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Talhão 13').length).toBeGreaterThan(0)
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
    await userEvent.click(screen.getByRole('button', { name: 'Excluir fazenda' }))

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

  it('mostra na janela a mensagem do servidor quando a exclusão é recusada (409)', async () => {
    mockApi([], {
      recusarExclusao: 'Encerre a safra antes de excluir o talhão',
    })
    renderComId('10')

    await screen.findByRole('heading', { name: 'Fazenda Boa Vista' })
    await userEvent.click(screen.getByRole('button', { name: 'Excluir fazenda' }))
    const dialog = screen.getByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Encerre a safra antes de excluir o talhão',
    )
    expect(navegarMock).not.toHaveBeenCalled()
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
    renderComId('10')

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
    renderComId('10')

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
    renderComId('10')

    await screen.findByRole('heading', { name: 'Fazenda Boa Vista' })
    expect(screen.getByText('Latitude').nextSibling).toHaveTextContent('-13,452134')
    expect(screen.getByText('Longitude').nextSibling).toHaveTextContent('-56,089201')
    expect(screen.getByText('Localização definida')).toBeInTheDocument()
    expect(
      await screen.findByRole('img', { name: /prévia da localização/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /editar localização/i }),
    ).toBeInTheDocument()
  })
})
