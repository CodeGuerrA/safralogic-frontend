import { useMutation, useQueryClient } from '@tanstack/react-query'
import { excluirProdutor } from '@/api/recursos'
import { produtoresOptions } from './consultas'

/** Exclui o produtor e só termina depois de a lista de produtores ser buscada de novo. */
export function useExcluirProdutor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => excluirProdutor(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: produtoresOptions().queryKey }),
  })
}
