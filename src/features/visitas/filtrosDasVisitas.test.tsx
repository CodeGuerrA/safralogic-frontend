import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import {
  UrlAtual,
  escolher,
  opcoesDe,
  primeiraColuna,
  limparFiltros,
} from '@/test/filtros'
import { PainelVisitas } from './PainelVisitas'

// Filtros e ordem da lista de visitas do talhão (hoje é 16/11/2026).

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function visita(id: number, title: string, status: string, date: string, nivel?: string) {
  return {
    id,
    fieldId: 100,
    cycleId: 900,
    title,
    date,
    horaInicio: '07:00:00',
    dataFim: null,
    horaFim: null,
    diagnostico: '',
    atividades: '',
    proximasEtapas: '',
    fotos: [],
    status,
    diagnosticItems: nivel ? [{ id: id, name: 'Item', type: 'PEST', nivel }] : [],
    createdAt: `${date}T07:00:00`,
    updatedAt: `${date}T07:00:00`,
  }
}

const VISITAS = [
  visita(1, 'Rotina', 'OPEN', '2026-11-10'),
  visita(2, 'Pragas', 'FINALIZED', '2026-10-01', 'SEVERO'),
  visita(3, 'Ferrugem', 'FINALIZED', '2025-05-01', 'LEVE'),
]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 16, 9, 0))
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/visits')) return json(VISITAS)
    return json([])
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('PainelVisitas: filtros', () => {
  it('filtra pela situação, conta "N de M" e limpa', async () => {
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<PainelVisitas talhaoId={100} emAba />)
    await screen.findByText('Rotina')

    await escolher(usuario, /^Situação:/, /Em andamento/)

    expect(primeiraColuna()).toEqual(['Rotina'])
    expect(screen.getByText('Mostrando 1 de 3 visitas')).toBeInTheDocument()
    await limparFiltros(usuario)
    expect(primeiraColuna()).toHaveLength(3)
  })

  it('filtra pela maior gravidade do diagnóstico e só oferece as que existem', async () => {
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(<PainelVisitas talhaoId={100} emAba />)
    await screen.findByText('Rotina')

    const gravidades = (await opcoesDe(usuario, /^Gravidade:/)).join('|')
    expect(gravidades).toContain('Severo')
    expect(gravidades).not.toContain('Moderado')

    await escolher(usuario, /^Gravidade:/, /Severo/)
    expect(primeiraColuna()).toEqual(['Pragas'])
  })

  it('filtra pelo período e ordena pela data e pelo título', async () => {
    const usuario = userEvent.setup({ advanceTimers: () => {} })
    renderComProviders(
      <>
        <PainelVisitas talhaoId={100} emAba />
        <UrlAtual />
      </>,
    )
    await screen.findByText('Rotina')

    await escolher(usuario, /^Período:/, /Este mês/)
    expect(primeiraColuna()).toEqual(['Rotina'])
    expect(screen.getByTestId('url').textContent).toContain('vis-periodo=mes')
    await limparFiltros(usuario)

    await escolher(usuario, /Ordenar por/, /Mais antiga/)
    expect(primeiraColuna()).toEqual(['Ferrugem', 'Pragas', 'Rotina'])
    await escolher(usuario, /Ordenar por/, /Título A–Z/)
    expect(primeiraColuna()).toEqual(['Ferrugem', 'Pragas', 'Rotina'])
  })
})
