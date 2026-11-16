import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { excluirTalhao, listarTalhoes, restaurarTalhao } from '@/api/recursos'

export type { Talhao } from '@/api/tipos'

/** Todos os talhões do usuário. A chave é compartilhada por todas as telas que os listam. */
export const talhoesOptions = () =>
  queryOptions({ queryKey: ['talhoes'], queryFn: listarTalhoes })

/** Atualiza a lista de talhões; devolve a promessa para quem precisa esperar a lista nova. */
export function useAtualizarTalhoes() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: talhoesOptions().queryKey })
}

/** Exclui o talhão e só termina depois de a lista de talhões ser buscada de novo. */
export function useExcluirTalhao() {
  const atualizar = useAtualizarTalhoes()
  return useMutation({
    mutationFn: (id: number) => excluirTalhao(id),
    onSuccess: atualizar,
  })
}

/** Desfaz a exclusão no servidor. Quem chama atualiza a lista com `useAtualizarTalhoes`. */
export function useRestaurarTalhao() {
  return useMutation({ mutationFn: (id: number) => restaurarTalhao(id) })
}
