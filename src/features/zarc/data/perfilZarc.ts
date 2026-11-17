import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { salvarPerfilZarc } from '@/api/recursos'
import type { ManejoZarc, NivelManejoZarc } from '@/api/tipos'
import { janelaPlantioOptions } from './janelaPlantio'
import { invalidarZarcDoTalhao } from './invalidacao'

/** O manejo salvo do talhão: vem junto da janela, na mesma consulta (sem pedido a mais). */
export function usePerfilZarc(talhaoId: number | null | undefined) {
  return useQuery({
    ...janelaPlantioOptions(talhaoId),
    select: (janela) => janela.profile,
  })
}

export interface DadosDoPerfilZarc {
  management: ManejoZarc
  managementLevel: NivelManejoZarc | null
  /** O solo salvo atual (ou o novo); nulo tira o solo salvo. */
  soilCode: number | null
}

/** Grava o manejo e refaz a janela e as avaliações do talhão. */
export function useSalvarPerfilZarc(talhaoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (dados: DadosDoPerfilZarc) => salvarPerfilZarc(talhaoId, dados),
    onSuccess: () => invalidarZarcDoTalhao(queryClient, talhaoId),
  })
}
