import { queryOptions } from '@tanstack/react-query'
import { listarOperacoes } from '@/api/recursos'

export type { Operacao } from '@/api/tipos'

/** Todas as operações do usuário. A chave é compartilhada por todas as telas que as listam. */
export const operacoesOptions = () =>
  queryOptions({ queryKey: ['operacoes'], queryFn: listarOperacoes })
