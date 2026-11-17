import { useQuery } from '@tanstack/react-query'
import { listarCiclosDoTalhao, listarTalhoes } from '@/api/recursos'

/**
 * O id da safra ativa do talhão que a pessoa escolheu no formulário, ou nulo. É o mesmo caminho
 * que a ficha do talhão usa, com a mesma chave, então a resposta costuma vir do cache.
 */
export function useSafraAtivaDoTalhao(
  talhaoId: number | null,
  ligado: boolean,
): number | null {
  const ciclos = useQuery({
    queryKey: ['ciclos', talhaoId],
    queryFn: () => listarCiclosDoTalhao(talhaoId!),
    enabled: ligado && talhaoId !== null,
  })
  return ciclos.data?.find((c) => c.status === 'ACTIVE')?.id ?? null
}

/** A fazenda do talhão, que é a dona do estoque; a lista de talhões já está em cache na maioria das telas. */
export function useFazendaDoTalhao(
  talhaoId: number | null,
  ligado: boolean,
): number | null {
  const talhoes = useQuery({
    queryKey: ['talhoes'],
    queryFn: listarTalhoes,
    enabled: ligado && talhaoId !== null,
  })
  return talhoes.data?.find((t) => t.id === talhaoId)?.farmId ?? null
}
