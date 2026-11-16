import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  excluirOperacao,
  reagendarOperacao,
  restaurarOperacao,
  type ReagendamentoPayload,
} from '@/api/recursos'
import { invalidarOperacoes } from '../invalidarOperacoes'
import { operacoesOptions } from './consultas'

/** Atualiza as operações e o resultado da safra que soma o custo delas (toda mudança de operação). */
export function useAtualizarOperacoes() {
  const queryClient = useQueryClient()
  return () => invalidarOperacoes(queryClient)
}

/** Atualiza só a lista de operações (o que o "Desfazer" da exclusão sempre atualizou). */
export function useAtualizarListaDeOperacoes() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: operacoesOptions().queryKey })
}

/** Exclui a operação e só termina depois de as listas e o resultado da safra serem buscados de novo. */
export function useExcluirOperacao() {
  const atualizar = useAtualizarOperacoes()
  return useMutation({
    mutationFn: (id: number) => excluirOperacao(id),
    onSuccess: atualizar,
  })
}

/** Desfaz a exclusão no servidor. Quem chama atualiza a lista com `useAtualizarListaDeOperacoes`. */
export function useRestaurarOperacao() {
  return useMutation({ mutationFn: (id: number) => restaurarOperacao(id) })
}

export interface PedidoDeReagendamento {
  readonly id: number
  readonly dados: ReagendamentoPayload
}

/** Muda a data da operação no servidor. Quem chama atualiza com `useAtualizarOperacoes`. */
export function useReagendarOperacao() {
  return useMutation({
    mutationFn: ({ id, dados }: PedidoDeReagendamento) => reagendarOperacao(id, dados),
  })
}
