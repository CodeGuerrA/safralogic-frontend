import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useHistoricoDosRelatorios } from './useHistoricoDosRelatorios'

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockServidor() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/reports/paged'))
      return json({
        content: [],
        page: { size: 20, number: 0, totalElements: 43, totalPages: 3 },
      })
    return json([])
  })
}

function usar(url: string) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
    </QueryClientProvider>
  )
  return renderHook(
    () => ({ historico: useHistoricoDosRelatorios(), busca: useLocation().search }),
    { wrapper },
  )
}

describe('useHistoricoDosRelatorios', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lê a página da URL contando de 1 e entrega contando de 0', async () => {
    mockServidor()
    const { result } = usar('/?pagina=3')

    expect(result.current.historico.pagina).toBe(2)
    await waitFor(() => expect(result.current.historico.relatorios.isSuccess).toBe(true))
  })

  it.each(['0', '-2', 'abc', '1.5', ''])(
    '?pagina=%s inválido vira a primeira página',
    async (valor) => {
      mockServidor()
      const { result } = usar(`/?pagina=${valor}`)

      expect(result.current.historico.pagina).toBe(0)
      await waitFor(() =>
        expect(result.current.historico.relatorios.isSuccess).toBe(true),
      )
    },
  )

  it('trocar a busca volta para a página 1, na mesma troca de URL', async () => {
    mockServidor()
    const { result } = usar('/?pagina=3&q=soja')
    await waitFor(() => expect(result.current.historico.relatorios.isSuccess).toBe(true))

    act(() => result.current.historico.limpar())

    expect(result.current.busca).toBe('')
    expect(result.current.historico.pagina).toBe(0)
  })

  it('ir para a próxima página grava ?pagina= e voltar à primeira apaga', async () => {
    mockServidor()
    const { result } = usar('/')
    await waitFor(() => expect(result.current.historico.relatorios.isSuccess).toBe(true))

    act(() => result.current.historico.irParaPagina(1))
    expect(result.current.busca).toBe('?pagina=2')

    act(() => result.current.historico.irParaPagina(0))
    expect(result.current.busca).toBe('')
  })
})
