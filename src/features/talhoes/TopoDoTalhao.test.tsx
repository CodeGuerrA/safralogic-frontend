import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Fazenda, Operacao, Talhao } from '@/api/tipos'
import { TopoDoTalhao } from './TopoDoTalhao'

const talhao: Talhao = {
  id: 100,
  farmId: 10,
  name: 'Talhão 12',
  area: 148.5,
  crop: 'Soja',
  soilType: 'Latossolo',
} as Talhao

const fazenda = { id: 10, producerId: 1, name: 'Fazenda Boa Vista', fieldCount: 1 } as Fazenda

function operacao(parcial: Partial<Operacao>): Operacao {
  return {
    id: 1,
    fieldId: 100,
    cycleId: null,
    type: 'SPRAYING',
    status: 'PENDING',
    date: '2026-10-07',
    hora: '06:00',
    produto: null,
    dosagem: null,
    area: null,
    equipamento: null,
    operador: null,
    variedadeCultura: null,
    estimativaProdutividade: null,
    umidadeGraos: null,
    destino: null,
  completionNotes: null,
    ...parcial,
  }
}

function json(corpo: unknown) {
  return new Response(JSON.stringify(corpo), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** O backend manda `time` com segundos; listarOperacoes converte para `hora`. */
function mockApi(operacoes: Operacao[], ciclos: unknown[] = []) {
  const doBackend = operacoes.map(({ hora, ...resto }) => ({ ...resto, time: `${hora}:00` }))
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/cycles')) return json(ciclos)
    if (url.includes('/operations')) return json(doBackend)
    return json([])
  })
}

function renderizar(aoVerOperacoes = vi.fn()) {
  renderComProviders(
    <TopoDoTalhao talhao={talhao} fazenda={fazenda} aoVerOperacoes={aoVerOperacoes} />,
  )
  return aoVerOperacoes
}

describe('TopoDoTalhao', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 9, 7, 9, 0))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('escreve o atraso e o dia, e a de hoje diz "Hoje, às"', async () => {
    mockApi([
      operacao({ id: 1, type: 'LIMING', date: '2026-10-02' }),
      operacao({ id: 2, type: 'SPRAYING', date: '2026-10-07', hora: '07:00' }),
      operacao({ id: 3, type: 'PLANTING', date: '2026-10-06' }),
    ])
    renderizar()

    expect(await screen.findByText('Atrasada há 5 dias, era 02/10/2026')).toBeInTheDocument()
    // Singular e hoje.
    expect(screen.getByText('Atrasada há 1 dia, era 06/10/2026')).toBeInTheDocument()
    expect(screen.getByText('Hoje, às 07:00')).toBeInTheDocument()
    // A mais atrasada vem primeiro.
    const linhas = within(screen.getByRole('group', { name: /Precisa de atenção/ })).getAllByRole('listitem')
    expect(linhas[0]).toHaveTextContent('Calagem')
  })

  it('Remarcar abre a janela de edição da operação', async () => {
    mockApi([operacao({ type: 'LIMING', date: '2026-10-02' })])
    renderizar()

    await userEvent.click(await screen.findByRole('button', { name: /Remarcar/ }))

    expect(await screen.findByRole('dialog', { name: 'Editar operação' })).toBeInTheDocument()
  })

  it('mostra no máximo 3 linhas e leva às operações quando há mais', async () => {
    mockApi([1, 2, 3, 4, 5].map((id) => operacao({ id, date: '2026-10-01' })))
    const ver = renderizar()

    expect(await screen.findAllByRole('button', { name: /Remarcar/ })).toHaveLength(3)
    await userEvent.click(screen.getByRole('button', { name: 'Ver as 5 operações' }))
    expect(ver).toHaveBeenCalled()
  })

  it('sem pendência urgente, diz "Em dia" e mostra a próxima operação sem ação', async () => {
    mockApi([
      operacao({ id: 1, type: 'HARVESTING', date: '2026-10-22', hora: '07:30' }),
      operacao({ id: 2, type: 'PLANTING', date: '2026-09-25', status: 'COMPLETED' }),
    ])
    renderizar()

    expect(await screen.findByText('Em dia')).toBeInTheDocument()
    const resumo = screen.getByRole('region', { name: 'Resumo do talhão' })
    expect(within(resumo).getAllByText('Colheita').length).toBeGreaterThan(0)
    expect(screen.getByText('22/10/2026, às 07:30')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Remarcar/ })).not.toBeInTheDocument()
    expect(resumo).toHaveTextContent('Operações1 de 2 feitas')
  })

  it('sem nenhuma operação, oferece agendar', async () => {
    mockApi([])
    renderizar()

    expect(await screen.findByText('Nenhuma operação agendada')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Agendar operação' }))
    expect(await screen.findByRole('dialog', { name: 'Agendar operação' })).toBeInTheDocument()
    expect(screen.getByText('Nenhuma operação nesta safra ainda')).toBeInTheDocument()
  })

  it('mostra os dados do talhão e a safra atual', async () => {
    mockApi(
      [],
      [
        {
          id: 7,
          fieldId: 100,
          name: 'Safra Soja 2026/27',
          culture: 'Soja',
          startDate: '2026-09-20',
          endDate: null,
          status: 'ACTIVE',
        },
      ],
    )
    renderizar()

    expect(await screen.findByText('Safra Soja 2026/27, desde 20/09/2026')).toBeInTheDocument()
    const resumo = screen.getByRole('region', { name: 'Resumo do talhão' })
    expect(resumo).toHaveTextContent('Área148,5 ha')
    expect(resumo).toHaveTextContent('CulturaSoja')
    expect(resumo).toHaveTextContent('SoloLatossolo')
    expect(within(resumo).getByRole('link', { name: 'Fazenda Boa Vista' })).toHaveAttribute(
      'href',
      '/fazendas/10',
    )
  })

  it('a linha da safra lista cada operação com tipo, data e situação', async () => {
    mockApi([
      operacao({ id: 1, type: 'PLANTING', date: '2026-09-25', status: 'COMPLETED' }),
      operacao({ id: 2, type: 'LIMING', date: '2026-10-02' }),
      operacao({ id: 3, type: 'HARVESTING', date: '2026-10-22', hora: '07:30' }),
    ])
    renderizar()

    const titulo = await screen.findByRole('heading', { name: 'Linha da safra' })
    const lista = await within(titulo.parentElement as HTMLElement).findByRole('list')
    const itens = within(lista).getAllByRole('listitem').map((li) => li.textContent)
    expect(itens).toEqual([
      'Plantio, 25/09/2026, 06:00, feita',
      'Calagem, 02/10/2026, 06:00, atrasada',
      'Colheita, 22/10/2026, 07:30, a fazer',
    ])
  })
})
