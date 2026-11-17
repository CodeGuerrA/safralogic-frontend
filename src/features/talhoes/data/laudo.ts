import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  buscarAnaliseSolo,
  excluirAnaliseSolo,
  ligarAmostraAoTalhao,
  listarAnalisesSolo,
  listarCamadasAnalise,
  reextrairAnaliseSolo,
  revisarCamada,
} from '@/api/recursos'
import { ApiError } from '@/api/client'
import type {
  AnaliseSolo,
  CamadaAnalise,
  CampoRevisavel,
  UnidadeDoLaudo,
} from '@/api/tipos'

export { baixarPdfAnaliseSolo } from '@/api/recursos'
export type {
  AnaliseSolo,
  CamadaAnalise,
  CampoRevisavel,
  UnidadeDoLaudo,
} from '@/api/tipos'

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
      await queryClient.invalidateQueries({
        queryKey: interpretacaoDaCamadaKey(analiseId),
      })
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

/** Enquanto algum laudo está sendo lido, a lista se atualiza nesse ritmo; parada quando nenhum está. */
const INTERVALO_DA_LEITURA_MS = 3000

/**
 * Laudos do talhão. A chave é a mesma da ficha (as contagens das abas não pedem de novo) e a lista
 * acompanha a leitura: enquanto houver laudo em `PENDING`, busca de novo até ele virar lido ou falhar.
 */
export function useLaudosDoTalhao(talhaoId: number) {
  return useQuery({
    queryKey: [...CHAVE_DOS_LAUDOS, talhaoId] as const,
    queryFn: () => listarAnalisesSolo(talhaoId),
    refetchInterval: (consulta) =>
      consulta.state.data?.some((l: AnaliseSolo) => l.extractionStatus === 'PENDING')
        ? INTERVALO_DA_LEITURA_MS
        : false,
  })
}

export interface PedidoDeNovaLeitura {
  readonly analiseId: number
  /** Laudo revisado: relê mesmo assim, apagando as correções (só depois de a pessoa confirmar). */
  readonly force: boolean
}

/** Por que o servidor recusou o pedido de nova leitura, pelo `code` do corpo do erro (409). */
export type RecusaDaLeitura = 'EM_ANDAMENTO' | 'JA_REVISADO' | null

const RECUSAS: Record<string, RecusaDaLeitura> = {
  SOIL_ANALYSIS_EXTRACTION_IN_PROGRESS: 'EM_ANDAMENTO',
  SOIL_ANALYSIS_ALREADY_REVIEWED: 'JA_REVISADO',
}

/** `null` quando o erro não é 409 ou não traz um código conhecido (servidor antigo): é erro genérico. */
export function recusaDaLeitura(error: unknown): RecusaDaLeitura {
  if (!(error instanceof ApiError) || error.status !== 409) return null
  const codigo = (error.details as { code?: string } | undefined)?.code
  return (codigo && RECUSAS[codigo]) || null
}

/**
 * Pede a leitura do laudo de novo. Termina depois de a lista ser buscada outra vez, então a linha já
 * aparece como "Lendo"; num 409 a lista também é atualizada, porque o estado que a pessoa via estava velho.
 */
export function useLerLaudoDeNovo(talhaoId: number) {
  const queryClient = useQueryClient()
  const atualizar = () =>
    queryClient.invalidateQueries({ queryKey: [...CHAVE_DOS_LAUDOS, talhaoId] })
  return useMutation({
    mutationFn: ({ analiseId, force }: PedidoDeNovaLeitura) =>
      reextrairAnaliseSolo(analiseId, force),
    onSuccess: atualizar,
    onError: (error) =>
      error instanceof ApiError && error.status === 409 ? atualizar() : undefined,
  })
}

/** Exclui o laudo e só termina depois de a lista do talhão ser buscada de novo. */
export function useExcluirLaudo(talhaoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (analiseId: number) => excluirAnaliseSolo(analiseId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [...CHAVE_DOS_LAUDOS, talhaoId] }),
  })
}
