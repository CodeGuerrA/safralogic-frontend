import type { MetodoGesso, PadroesDaCultura, UnidadeCation } from '@/api/tipos'
import type { LeituraMetodo } from './Instrumento'
import type { EntradasCalculadora } from './entradas'

/** O que todo painel de método recebe da calculadora do talhão. */
export interface PropsPainel {
  readonly talhaoId: number
  /** Camada do laudo escolhida no seletor; nula com teores digitados (CALC-11). */
  readonly camadaLaudoId?: number | null
  /** UF da fazenda: o backend avisa quando o método não é o da região. */
  readonly uf: string | null
  readonly entradas: EntradasCalculadora
  readonly alterar: (mudanca: Partial<EntradasCalculadora>) => void
  readonly aoLer: (leitura: LeituraMetodo) => void
  /** O manual de gesso da região, para o painel do gesso dizer qual é; nulo fora das listas. */
  readonly gessoDaRegiao?: MetodoGesso | null
  /** O que a cultura do talhão preenche, com a fonte ou o motivo (CALC-09); nulo sem consulta. */
  readonly padroesDaCultura?: PadroesDaCultura | null
}

export const ROTULO_UNIDADE_CATION: Record<UnidadeCation, string> = {
  CMOLC_DM3: 'cmolc/dm³',
  MMOLC_DM3: 'mmolc/dm³',
}

export const CLASSE_SELECT =
  'border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full cursor-pointer rounded-lg border px-3 text-base transition-colors focus-visible:ring-4 focus-visible:outline-none sm:text-sm'

/** Grupo de campos do painel: título como legenda, régua fina entre grupos. */
export const CLASSE_GRUPO =
  'space-y-4 border-border border-t pt-5 first:border-t-0 first:pt-0'
export const CLASSE_LEGENDA = 'text-foreground text-sm font-semibold'
