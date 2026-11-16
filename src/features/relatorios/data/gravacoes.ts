import { useMutation, useQueryClient } from '@tanstack/react-query'
import { gerarRelatorio, type GerarRelatorioPayload } from '@/api/recursos'
import { relatoriosOptions } from './consultas'

/** Pede um relatório e só termina depois de a lista de relatórios ser buscada de novo. */
export function useGerarRelatorio() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (pedido: GerarRelatorioPayload) => gerarRelatorio(pedido),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: relatoriosOptions().queryKey }),
  })
}
