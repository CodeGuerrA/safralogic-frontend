import { useMutation, useQueryClient } from '@tanstack/react-query'
import { excluirFazenda } from '@/api/recursos'
import { fazendasOptions } from './consultas'

/** Exclui a fazenda e só termina depois de a lista de fazendas ser buscada de novo. */
export function useExcluirFazenda() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => excluirFazenda(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: fazendasOptions().queryKey }),
  })
}
