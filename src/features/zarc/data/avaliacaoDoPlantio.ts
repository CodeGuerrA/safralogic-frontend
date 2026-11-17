import { useQuery } from '@tanstack/react-query'
import { avaliarPlantio } from '@/api/recursos'

/**
 * O veredito do ZARC para a data e o grupo de cultivar. Só consulta com os dois; a chave inclui
 * os três (talhão, data, grupo). O manejo muda por `useSalvarPerfilZarc`, que invalida esta chave.
 */
export function useAvaliacaoDoPlantio(
  talhaoId: number | null | undefined,
  data: string | null | undefined,
  codigoDoCiclo: number | null | undefined,
) {
  return useQuery({
    queryKey: [
      'avaliacao-plantio',
      talhaoId,
      data ?? null,
      codigoDoCiclo ?? null,
    ] as const,
    queryFn: () =>
      avaliarPlantio(talhaoId as number, data as string, codigoDoCiclo as number),
    enabled: !!talhaoId && !!data && codigoDoCiclo != null,
    staleTime: 30_000,
    // A data muda enquanto a pessoa digita: mantém o veredito anterior até chegar o novo.
    placeholderData: (anterior, consultaAnterior) =>
      consultaAnterior?.queryKey[1] === talhaoId ? anterior : undefined,
  })
}
