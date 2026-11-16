import { queryOptions } from '@tanstack/react-query'
import { listarTalhoes } from '@/api/recursos'

export type { Talhao } from '@/api/tipos'

/** Todos os talhões do usuário. A chave é compartilhada por todas as telas que os listam. */
export const talhoesOptions = () =>
  queryOptions({ queryKey: ['talhoes'], queryFn: listarTalhoes })
