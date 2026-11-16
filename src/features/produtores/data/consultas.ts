import { queryOptions } from '@tanstack/react-query'
import { listarProdutores } from '@/api/recursos'

export type { Produtor } from '@/api/tipos'

/** Todos os produtores do usuário. A chave é compartilhada por todas as telas que os listam. */
export const produtoresOptions = () =>
  queryOptions({ queryKey: ['produtores'], queryFn: listarProdutores })
