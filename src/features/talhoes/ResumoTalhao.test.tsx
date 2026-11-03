import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderComProviders } from '@/test/render'
import type { Operacao, Talhao } from '@/api/tipos'
import { ResumoTalhao } from './ResumoTalhao'

const talhao: Talhao = {
  id: 100,
  farmId: 10,
  name: 'Talhão 12',
  area: 148.5,
  crop: 'Soja',
  soilType: 'Latossolo',
} as Talhao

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
    ...parcial,
  }
}

/** O backend manda `time` com segundos; listarOperacoes converte para `hora`. */
function mockOperacoes(operacoes: Operacao[]) {
  const doBackend = operacoes.map(({ hora, ...resto }) => ({
    ...resto,
    time: `${hora}:00`,
  }))
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(doBackend), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('ResumoTalhao', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 9, 7, 9, 0))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('mostra a área e o solo', () => {
    mockOperacoes([])
    renderComProviders(<ResumoTalhao talhao={talhao} />)

    expect(screen.getByRole('region', { name: 'Resumo do talhão' })).toHaveTextContent(
      'Área148,5haLatossolo',
    )
  })

  it('a próxima operação é a pendente mais cedo, e a de hoje diz "Hoje"', async () => {
    mockOperacoes([
      operacao({ id: 1, type: 'HARVESTING', date: '2026-10-22', hora: '07:00' }),
      operacao({ id: 2, type: 'SPRAYING', date: '2026-10-07', hora: '06:00' }),
      operacao({ id: 3, type: 'PLANTING', date: '2026-09-25', status: 'COMPLETED' }),
    ])
    renderComProviders(<ResumoTalhao talhao={talhao} />)

    expect(await screen.findByText('Pulverização')).toBeInTheDocument()
    expect(screen.getByText('Hoje, às 06:00')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Resumo do talhão' })).toHaveTextContent(
      'Operações feitas1de 3',
    )
  })

  it('pendente com data passada aparece como atrasada', async () => {
    mockOperacoes([operacao({ type: 'LIMING', date: '2026-10-01' })])
    renderComProviders(<ResumoTalhao talhao={talhao} />)

    expect(await screen.findByText('Atrasada, era 01/10/2026')).toBeInTheDocument()
  })

  it('sem pendente, diz que não há nenhuma agendada', async () => {
    mockOperacoes([operacao({ status: 'COMPLETED' })])
    renderComProviders(<ResumoTalhao talhao={talhao} />)

    expect(await screen.findByText('Nenhuma agendada')).toBeInTheDocument()
    expect(screen.getByText('Todas feitas')).toBeInTheDocument()
  })

  it('com muitas operações, conta as feitas, as que faltam e as atrasadas', async () => {
    const feitas = [1, 2, 3].map((id) => operacao({ id, status: 'COMPLETED' }))
    const atrasadas = [4, 5].map((id) => operacao({ id, date: '2026-10-01' }))
    const futuras = [6, 7, 8, 9, 10, 11, 12].map((id) =>
      operacao({ id, date: '2026-11-20' }),
    )
    mockOperacoes([...feitas, ...atrasadas, ...futuras])
    renderComProviders(<ResumoTalhao talhao={talhao} />)

    expect(await screen.findByText('9 a fazer, 2 atrasadas')).toBeInTheDocument()
    expect(screen.getByText('de 12')).toBeInTheDocument()
  })
})
