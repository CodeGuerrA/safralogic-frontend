import { useMutation, useQueryClient } from '@tanstack/react-query'
import { salvarPlanoDePlantio } from '@/api/recursos'
import { invalidarZarcDoTalhao } from './invalidacao'

export interface DadosDoPlanoDePlantio {
  safraId: number
  cultivarCycleCode: number
  /** ISO date (AAAA-MM-DD). */
  plannedPlantingDate: string
}

/** Grava o plano de plantio da safra e refaz a janela, as avaliações e a safra do talhão. */
export function useSalvarPlanoDePlantio(talhaoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ safraId, ...plano }: DadosDoPlanoDePlantio) =>
      salvarPlanoDePlantio(safraId, plano),
    onSuccess: () => invalidarZarcDoTalhao(queryClient, talhaoId),
  })
}
