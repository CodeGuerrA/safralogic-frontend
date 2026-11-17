import { queryOptions, useQuery } from '@tanstack/react-query'
import { obterJanelaPlantio } from '@/api/recursos'
import type { PerfilZarc } from '@/api/tipos'

/** Manejo e nível escolhidos na tela, para ver a janela de outro manejo sem gravar. */
export type PerfilDaConsulta = Pick<PerfilZarc, 'management' | 'managementLevel'>

/**
 * A janela de plantio do talhão. A tabela do ZARC muda uma vez por semana, no máximo; por isso
 * a resposta vale uma hora e a ficha e o formulário de operação dividem a mesma consulta.
 * `soilCode` é o grupo de solo escolhido na tela; sem ele, vale o do laudo. Sem `perfil`, o
 * servidor usa o manejo salvo do talhão.
 */
export const janelaPlantioOptions = (
  fieldId: number | null | undefined,
  soilCode?: number,
  perfil?: PerfilDaConsulta,
) =>
  queryOptions({
    queryKey: [
      'janela-plantio',
      fieldId,
      soilCode ?? null,
      perfil?.management ?? null,
      perfil?.managementLevel ?? null,
    ] as const,
    queryFn: () => obterJanelaPlantio(fieldId as number, soilCode, perfil),
    enabled: !!fieldId,
    staleTime: 60 * 60_000,
    // Trocar o grupo de solo mantém a janela anterior na tela enquanto a nova chega; outro talhão, não.
    placeholderData: (anterior, consultaAnterior) =>
      consultaAnterior?.queryKey[1] === fieldId ? anterior : undefined,
  })

export function useJanelaPlantio(
  fieldId: number | null | undefined,
  soilCode?: number,
  perfil?: PerfilDaConsulta,
) {
  return useQuery(janelaPlantioOptions(fieldId, soilCode, perfil))
}
