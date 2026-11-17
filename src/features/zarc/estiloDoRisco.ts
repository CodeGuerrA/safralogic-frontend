import type { RiscoZarc } from '@/api/tipos'

/** Cor de apoio de cada risco (tokens de estado do projeto); o risco vai sempre escrito junto. */
export const ESTILO_DO_RISCO: Record<RiscoZarc, string> = {
  0: 'border border-dashed border-border bg-muted/40 text-muted-foreground',
  20: 'bg-success-subtle text-success-strong',
  30: 'bg-warning-subtle text-warning-strong',
  40: 'bg-destructive-subtle text-destructive-strong',
}

/** A amostra da legenda: só a cor de fundo do risco. */
export const AMOSTRA_DO_RISCO: Record<RiscoZarc, string> = {
  0: 'border border-dashed border-border bg-muted/40',
  20: 'bg-success-subtle',
  30: 'bg-warning-subtle',
  40: 'bg-destructive-subtle',
}
