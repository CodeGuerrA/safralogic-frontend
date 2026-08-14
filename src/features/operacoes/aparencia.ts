import {
  Droplets,
  Mountain,
  Scissors,
  Sprout,
  SprayCan,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { TipoOperacao } from '@/api/tipos'

/**
 * Aparência das operações agrícolas: rótulo, cor e ícone.
 *
 * Fonte única de propósito — legenda, calendário e lista de próximas operações
 * leem daqui. Se cada um tivesse a própria tabela, bastaria uma divergir para
 * o agrônomo ver um ponto violeta na legenda e verde no calendário.
 *
 * As cores vêm dos tokens --op-*, independentes da marca: aqui cor distingue
 * categorias, não reforça identidade visual.
 */
export interface AparenciaOperacao {
  rotulo: string
  /** Referência ao token CSS, para passar ao FullCalendar. */
  cor: string
  /** Classe utilitária equivalente, para uso em JSX. */
  classeFundo: string
  icone: LucideIcon
}

export const APARENCIA_OPERACAO: Record<TipoOperacao, AparenciaOperacao> = {
  PLANTING: {
    rotulo: 'Plantio',
    cor: 'var(--op-plantio)',
    classeFundo: 'bg-op-plantio',
    icone: Sprout,
  },
  HARVESTING: {
    rotulo: 'Colheita',
    cor: 'var(--op-colheita)',
    classeFundo: 'bg-op-colheita',
    icone: Scissors,
  },
  SPRAYING: {
    rotulo: 'Pulverização',
    cor: 'var(--op-pulverizacao)',
    classeFundo: 'bg-op-pulverizacao',
    icone: SprayCan,
  },
  FERTILIZING: {
    rotulo: 'Adubação',
    cor: 'var(--op-adubacao)',
    classeFundo: 'bg-op-adubacao',
    icone: Droplets,
  },
  LIMING: {
    rotulo: 'Calagem',
    cor: 'var(--op-calagem)',
    classeFundo: 'bg-op-calagem',
    icone: Mountain,
  },
  OTHER: {
    rotulo: 'Outro',
    cor: 'var(--op-outro)',
    classeFundo: 'bg-op-outro',
    icone: Wrench,
  },
}

export const TIPOS_OPERACAO = Object.keys(APARENCIA_OPERACAO) as TipoOperacao[]
