import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserInfo } from '@/api/tokens'
import { AuthProvider } from './AuthProvider'
import type { AuthContextValue } from './auth-context'
import { useAuth } from './useAuth'

const sessao = vi.hoisted(() => ({ usuario: null as UserInfo | null, aoExpirar: null as null | (() => void) }))

vi.mock('@/api/tokens', () => ({ getUserInfo: () => sessao.usuario }))
vi.mock('@/api/auth', () => ({
  login: vi.fn(async (username: string) => {
    sessao.usuario = { userId: username } as UserInfo
  }),
  logout: vi.fn(async () => {
    sessao.usuario = null
  }),
}))
vi.mock('@/api/client', () => ({
  setSessionExpiredHandler: (handler: (() => void) | null) => {
    sessao.aoExpirar = handler
  },
}))

/** Monta o provedor com um cache já preenchido pela conta do Carlos. */
function montar() {
  const queryClient = new QueryClient()
  queryClient.setQueryData(['alertas', 'contagem'], 1)
  queryClient.setQueryData(['fazendas'], [{ nome: 'Fazenda Boa Vista' }])
  let auth!: AuthContextValue
  function Espiao() {
    auth = useAuth()
    return null
  }
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AuthProvider>
          <Espiao />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { queryClient, auth: () => auth }
}

describe('AuthProvider: dados de uma conta não passam para outra', () => {
  beforeEach(() => {
    sessao.usuario = { userId: 'carlos' } as UserInfo
    sessao.aoExpirar = null
  })

  it('apaga o cache ao sair', async () => {
    const { queryClient, auth } = montar()
    await act(() => auth().signOut())
    expect(queryClient.getQueryCache().getAll()).toEqual([])
  })

  it('apaga o cache quando a sessão vence', () => {
    const { queryClient } = montar()
    act(() => sessao.aoExpirar?.())
    expect(queryClient.getQueryCache().getAll()).toEqual([])
  })

  it('apaga o cache se outra pessoa entra sem ter passado pelo sair', async () => {
    const { queryClient, auth } = montar()
    await act(() => auth().signIn('guilherme', 'x'))
    expect(queryClient.getQueryData(['alertas', 'contagem'])).toBeUndefined()
    expect(auth().user?.userId).toBe('guilherme')
  })

  it('mantém o cache quando a mesma pessoa entra de novo', async () => {
    const { queryClient, auth } = montar()
    await act(() => auth().signIn('carlos', 'x'))
    expect(queryClient.getQueryData(['fazendas'])).toEqual([{ nome: 'Fazenda Boa Vista' }])
  })
})
