import type { Operacao } from '@/api/tipos'
import { estaAtrasada } from '@/features/operacoes/situacao'
import type { Situacao } from './agruparMarcas'

/** Como a linha da safra lê uma operação: feita, atrasada ou a fazer. */
export function situacaoDe(operacao: Operacao, hoje: string): Situacao {
  if (operacao.status === 'COMPLETED') return 'feita'
  return estaAtrasada(operacao, hoje) ? 'atrasada' : 'pendente'
}

export const TEXTO_SITUACAO: Record<Situacao, string> = {
  feita: 'feita',
  atrasada: 'atrasada',
  pendente: 'a fazer',
}
