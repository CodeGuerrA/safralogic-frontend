import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  buscarAnaliseSolo,
  ligarAmostraAoTalhao,
  listarCamadasAnalise,
  revisarCamada,
} from '@/api/recursos'
import type { CamadaAnalise, CampoRevisavel, UnidadeDoLaudo } from '@/api/tipos'

export { baixarPdfAnaliseSolo } from '@/api/recursos'
export type { AnaliseSolo, CamadaAnalise, CampoRevisavel, UnidadeDoLaudo } from '@/api/tipos'

/** O laudo (análise de solo) que está sendo revisado. */
export const analiseSoloOptions = (analiseId: number) =>
  queryOptions({
    queryKey: ['analise-solo', analiseId] as const,
    queryFn: () => buscarAnaliseSolo(analiseId),
  })

/** As camadas lidas do laudo. Só consulta depois que a leitura terminou (`leituraPronta`). */
export const camadasDaAnaliseOptions = (analiseId: number, leituraPronta: boolean) =>
  queryOptions({
    queryKey: ['analise-solo-camadas', analiseId] as const,
    queryFn: () => listarCamadasAnalise(analiseId),
    enabled: leituraPronta,
  })

/** Prefixo dos laudos listados no talhão: invalidar por ele atualiza a lista de todos os talhões. */
const CHAVE_DOS_LAUDOS = ['analises-solo'] as const
const interpretacaoDaCamadaKey = (analiseId: number) =>
  ['interpretacao-camada', analiseId] as const

export interface LigacaoDaAmostra {
  readonly camadaId: number
  readonly fieldId: number | null
  readonly depthFromCm: number | null
  readonly depthToCm: number | null
}

/**
 * Liga a amostra do laudo a um talhão (ou desliga). Termina depois de atualizar as camadas, a lista
 * de laudos do talhão ligado e a interpretação, que muda com a cultura do talhão (INT-01).
 */
export function useLigarAmostraAoTalhao(analiseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ camadaId, ...dados }: LigacaoDaAmostra) =>
      ligarAmostraAoTalhao(analiseId, camadaId, dados),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: camadasDaAnaliseOptions(analiseId, true).queryKey,
      })
      await queryClient.invalidateQueries({ queryKey: CHAVE_DOS_LAUDOS })
      await queryClient.invalidateQueries({ queryKey: interpretacaoDaCamadaKey(analiseId) })
    },
  })
}

export interface RevisaoDaCamada {
  readonly camadaId: number
  readonly valores: Partial<Record<CampoRevisavel, string | null>>
  readonly unidades: Partial<Record<CampoRevisavel, UnidadeDoLaudo>>
}

/** Grava a revisão de uma camada e já troca a camada no cache pela que o servidor devolveu. */
export function useRevisarCamada(analiseId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ camadaId, valores, unidades }: RevisaoDaCamada) =>
      revisarCamada(analiseId, camadaId, valores, unidades),
    onSuccess: (revisada) => {
      queryClient.setQueryData<CamadaAnalise[]>(
        camadasDaAnaliseOptions(analiseId, true).queryKey,
        (atuais) => atuais?.map((c) => (c.id === revisada.id ? revisada : c)),
      )
    },
  })
}

/** Depois de revisar: busca de novo o laudo, a lista do talhão e a interpretação. */
export function useAtualizarAposRevisao(analiseId: number, talhaoId: number) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: analiseSoloOptions(analiseId).queryKey }),
      queryClient.invalidateQueries({ queryKey: [...CHAVE_DOS_LAUDOS, talhaoId] }),
      queryClient.invalidateQueries({ queryKey: interpretacaoDaCamadaKey(analiseId) }),
    ])
}
