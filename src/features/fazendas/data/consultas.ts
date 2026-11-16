import { queryOptions } from '@tanstack/react-query'
import { listarFazendas } from '@/api/recursos'

export type { Fazenda } from '@/api/tipos'

/** Todas as fazendas do usuário. A chave é compartilhada por todas as telas que as listam. */
export const fazendasOptions = () =>
  queryOptions({ queryKey: ['fazendas'], queryFn: listarFazendas })
