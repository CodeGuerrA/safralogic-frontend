import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { excluirItemBiblioteca, listarBibliotecaAgricola } from '@/api/recursos'

export { ROTULO_TIPO_BIBLIOTECA } from '@/api/tipos'
export type { ItemBiblioteca } from '@/api/tipos'

/** Os itens da biblioteca agrícola (pragas, doenças, plantas daninhas e outros). */
export const bibliotecaAgricolaOptions = () =>
  queryOptions({ queryKey: ['biblioteca-agricola'], queryFn: listarBibliotecaAgricola })

/** Exclui o item e só termina depois de a biblioteca ser buscada de novo. */
export function useExcluirItemBiblioteca() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => excluirItemBiblioteca(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: bibliotecaAgricolaOptions().queryKey }),
  })
}
