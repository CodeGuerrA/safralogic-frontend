import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { UrlAtual, escolher, limparFiltros } from '@/test/filtros'
import type { Talhao } from '@/api/tipos'
import { VisitasDeTodosTalhoes } from './VisitasDeTodosTalhoes'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const TALHOES = new Map<number, Talhao>([
  [
    100,
    {
      id: 100,
      farmId: 10,
      name: 'Talhão 12',
      area: 50,
      crop: 'Soja',
      soilType: 'Argiloso',
    },
  ],
  [
    101,
    {
      id: 101,
      farmId: 10,
      name: 'Talhão 13',
      area: 40,
      crop: null,
      soilType: 'Argiloso',
    },
  ],
])

const TOTAL = 43

function visita(numero: number) {
  return {
    id: numero,
    fieldId: numero % 2 === 0 ? 100 : 101,
    cycleId: null,
    title: `Visita ${numero}`,
    date: '2026-11-10',
    horaInicio: '07:00:00',
    dataFim: null,
    horaFim: null,
    diagnostico: 'Folhas com manchas leves.',
    atividades: '',
    proximasEtapas: '',
    fotos: [],
    status: numero === 1 ? 'FINALIZED' : 'OPEN',
    diagnosticItems: [],
    createdAt: '2026-11-10T07:00:00',
    updatedAt: '2026-11-10T07:00:00',
  }
}

/** Faz o papel do Spring: 43 visitas, páginas de 20, filtradas só pelo que o teste confere. */
function mockApi(total = TOTAL) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/cycles')) return json([])
    if (url.includes('/visits?')) {
      const parametros = new URL(url, 'http://teste.local').searchParams
      const pagina = Number(parametros.get('page'))
      const tamanho = Number(parametros.get('size'))
      const inicio = pagina * tamanho
      const itens = Array.from(
        { length: Math.max(Math.min(tamanho, total - inicio), 0) },
        (_, i) => visita(inicio + i + 1),
      )
      return json({
        content: itens,
        page: {
          size: tamanho,
          number: pagina,
          totalElements: total,
          totalPages: Math.ceil(total / tamanho),
        },
      })
    }
    return json([])
  })
}

const urlsDeVisitas = (espiao: ReturnType<typeof mockApi>) =>
  espiao.mock.calls.map(([url]) => String(url)).filter((u) => u.includes('/visits?'))

describe('VisitasDeTodosTalhoes (hoje é 16/11/2026)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 16, 9, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('abre sem filtro, com talhão em link e o total escrito', async () => {
    const espiao = mockApi()
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)

    expect(await screen.findByText('Mostrando 1–20 de 43')).toBeInTheDocument()

    const primeira = urlsDeVisitas(espiao)[0]!
    expect(primeira).not.toContain('from=')
    expect(primeira).not.toContain('fieldId=')
    expect(primeira).toContain('page=0')
    expect(primeira).toContain('size=20')

    expect(screen.getAllByRole('link', { name: 'Talhão 13' })[0]).toHaveAttribute(
      'href',
      '/talhoes/101',
    )
    expect(screen.getByText('Finalizada')).toBeInTheDocument()
    // Sem busca local: ela só enxergaria a página, não o período.
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('filtrar o período vai para a consulta do servidor, pela primeira página, e limpar volta', async () => {
    const espiao = mockApi()
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(
      <>
        <VisitasDeTodosTalhoes talhaoPorId={TALHOES} />
        <UrlAtual />
      </>,
    )
    await screen.findByText('Mostrando 1–20 de 43')
    await usuario.click(screen.getByRole('button', { name: /Próxima/ }))
    await screen.findByText('Mostrando 21–40 de 43')

    await escolher(usuario, /^Período:/, /Este mês/)

    await waitFor(() => {
      const ultima = urlsDeVisitas(espiao).at(-1)!
      expect(ultima).toContain('from=2026-11-01')
      expect(ultima).toContain('to=2026-11-30')
      expect(ultima).toContain('page=0')
    })
    expect(screen.getByTestId('url').textContent).toContain('vis-periodo=mes')

    await limparFiltros(usuario)
    await waitFor(() => expect(urlsDeVisitas(espiao).at(-1)!).not.toContain('from='))
  })

  it('filtrar o talhão consulta o servidor com o fieldId', async () => {
    const espiao = mockApi()
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)
    await screen.findByText('Mostrando 1–20 de 43')

    await escolher(usuario, /^Talhão:/, /Talhão 13/)

    await waitFor(() => expect(urlsDeVisitas(espiao).at(-1)!).toContain('fieldId=101'))
  })

  it('o filtro vem do endereço (?vis-periodo=) e o que o servidor não achou oferece limpar', async () => {
    const espiao = mockApi(0)
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />, {
      initialEntries: ['/?vis-periodo=ano'],
    })

    expect(await screen.findByText(/Nenhum.* com esses filtros/)).toBeInTheDocument()
    expect(urlsDeVisitas(espiao)[0]).toContain('from=2026-01-01')
    expect(
      screen.getAllByRole('button', { name: /limpar filtros/i }).length,
    ).toBeGreaterThan(0)
  })

  it('pagina no servidor e escreve o intervalo mostrado', async () => {
    const espiao = mockApi()
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)
    await screen.findByText('Mostrando 1–20 de 43')
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: /Próxima/ }))

    expect(await screen.findByText('Mostrando 21–40 de 43')).toBeInTheDocument()
    expect(urlsDeVisitas(espiao).some((u) => u.includes('page=1'))).toBe(true)

    await usuario.click(screen.getByRole('button', { name: /Próxima/ }))
    expect(await screen.findByText('Mostrando 41–43 de 43')).toBeInTheDocument()
  })

  it('clicar na linha abre o detalhe da visita', async () => {
    mockApi()
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)

    await usuario.click(await screen.findByRole('button', { name: 'Visita 2' }))

    const janela = await screen.findByRole('dialog')
    expect(within(janela).getByText('Folhas com manchas leves.')).toBeInTheDocument()
    expect(
      within(janela).getByRole('button', { name: 'Finalizar visita' }),
    ).toBeInTheDocument()
  })

  it('sem visita nenhuma, explica o que entra aqui', async () => {
    mockApi(0)
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)

    expect(await screen.findByText('Nenhuma visita registrada')).toBeInTheDocument()
  })

  it('erro do servidor oferece tentar de novo', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)

    expect(
      await screen.findByText('Não deu para carregar as visitas', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar de novo/i })).toBeInTheDocument()
  })

  it('o resumo "Mostrando" só muda quando a página nova chega', async () => {
    const espiao = mockApi()
    const original = espiao.getMockImplementation()!
    let liberar: () => void = () => {}
    const segura = new Promise<void>((resolve) => {
      liberar = resolve
    })
    espiao.mockImplementation(async (input, init) => {
      if (String(input).includes('page=1')) await segura
      return original(input, init)
    })
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)
    await screen.findByText('Mostrando 1–20 de 43')

    await usuario.click(screen.getByRole('button', { name: /Próxima/ }))
    expect(screen.getByText('Mostrando 1–20 de 43')).toBeInTheDocument()
    expect(screen.queryByText('Mostrando 21–40 de 43')).not.toBeInTheDocument()

    liberar()
    expect(await screen.findByText('Mostrando 21–40 de 43')).toBeInTheDocument()
  })

  it('visita sem hora de início mostra só a data, sem "às" solto', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).includes('/visits?')) {
        return json({
          content: [{ ...visita(2), horaInicio: null }],
          page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
        })
      }
      return json([])
    })
    renderComProviders(<VisitasDeTodosTalhoes talhaoPorId={TALHOES} />)

    const linha = (await screen.findByText('Visita 2')).closest('tr')!
    expect(linha.textContent).not.toMatch(/às\s*$|às\s*(?=\S*$)/)
    expect(linha.textContent).not.toContain(' às')
  })
})
