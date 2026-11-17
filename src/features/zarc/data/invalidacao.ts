import type { QueryClient } from '@tanstack/react-query'

/** Manejo ou plano mudou: a janela, as avaliações e a safra do talhão precisam ser buscadas de novo. */
export function invalidarZarcDoTalhao(queryClient: QueryClient, talhaoId: number) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['janela-plantio', talhaoId] }),
    queryClient.invalidateQueries({ queryKey: ['avaliacao-plantio', talhaoId] }),
    queryClient.invalidateQueries({ queryKey: ['ciclos', talhaoId] }),
  ])
}
