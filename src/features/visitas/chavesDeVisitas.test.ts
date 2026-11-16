import { describe, expect, it } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { chaveVisitasTodas, invalidarVisitas } from './chavesDeVisitas'

describe('invalidarVisitas', () => {
  it('invalida a lista do talhão e a lista paginada do painel, pelo prefixo', async () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(['visitas', 100], [])
    queryClient.setQueryData(chaveVisitasTodas('2026-11-01', '2026-11-30', 2), {})
    queryClient.setQueryData(['operacoes', 100], [])

    await invalidarVisitas(queryClient)

    expect(queryClient.getQueryState(['visitas', 100])?.isInvalidated).toBe(true)
    expect(
      queryClient.getQueryState(chaveVisitasTodas('2026-11-01', '2026-11-30', 2))?.isInvalidated,
    ).toBe(true)
    expect(queryClient.getQueryState(['operacoes', 100])?.isInvalidated).toBe(false)
  })
})
