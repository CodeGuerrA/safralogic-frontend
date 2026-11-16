import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAlterarPrecoEsperado } from './precoEsperado'

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('useAlterarPrecoEsperado', () => {
  afterEach(() => vi.restoreAllMocks())

  it('só termina depois de invalidar, pelo prefixo, a safra, o resultado e o comparativo', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({ id: 7 }))
    const queryClient = new QueryClient()
    let liberar: () => void = () => undefined
    const espera = new Promise<void>((resolver) => {
      liberar = resolver
    })
    const invalidar = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockImplementation(() => espera)
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(
      () => useAlterarPrecoEsperado({ id: 7, fieldId: 100 }),
      {
        wrapper,
      },
    )

    let terminou = false
    const promessa = result.current.mutateAsync(120).then(() => {
      terminou = true
    })

    await waitFor(() => expect(invalidar).toHaveBeenCalledTimes(4))
    const chaves = invalidar.mock.calls.map(([filtro]) => filtro?.queryKey)
    expect(chaves).toEqual(
      expect.arrayContaining([
        ['ciclos', 100],
        ['operacoes-da-safra'],
        ['resultado-da-safra'],
        ['resultados-do-talhao'],
      ]),
    )
    // A invalidação ainda não terminou: a gravação não pode ter terminado (o diálogo não fecha).
    expect(terminou).toBe(false)
    liberar()
    await promessa
    expect(terminou).toBe(true)
  })
})
