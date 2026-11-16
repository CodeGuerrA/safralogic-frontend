import type { ReactElement, ReactNode } from 'react'
import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/features/auth/AuthProvider'

function Providers({
  children,
  initialEntries,
  queryClient,
}: {
  readonly children: ReactNode
  readonly initialEntries?: string[]
  readonly queryClient: QueryClient
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthProvider>{children}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

/**
 * `caminhoRota` só é necessário para páginas que leem parâmetro de rota
 * (useParams): sem um <Route> de verdade o parâmetro nunca existe. Nesse caso
 * `initialEntries` diz qual URL abrir.
 */
// Fast Refresh não se aplica a helper de teste — regra irrelevante aqui.
// eslint-disable-next-line react/only-export-components
export function renderComProviders(
  ui: ReactElement,
  opcoes?: { initialEntries?: string[]; caminhoRota?: string; queryClient?: QueryClient },
) {
  const queryClient =
    opcoes?.queryClient ?? new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const conteudo = opcoes?.caminhoRota ? (
    <Routes>
      <Route path={opcoes.caminhoRota} element={ui} />
    </Routes>
  ) : (
    ui
  )
  return {
    queryClient,
    ...render(conteudo, {
      wrapper: ({ children }) => (
        <Providers initialEntries={opcoes?.initialEntries} queryClient={queryClient}>
          {children}
        </Providers>
      ),
    }),
  }
}
