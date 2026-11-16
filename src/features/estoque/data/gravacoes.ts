import { useMutation, useQueryClient } from '@tanstack/react-query'
import { excluirInsumo } from '@/api/recursos'
import { CHAVE_DOS_INSUMOS } from './consultas'

/** Exclui o insumo e só termina depois de as páginas do estoque serem buscadas de novo. */
export function useExcluirInsumo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => excluirInsumo(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_DOS_INSUMOS }),
  })
}
