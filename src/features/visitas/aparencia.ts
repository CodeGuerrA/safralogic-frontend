import type { SeverityLevel } from '@/api/tipos'

export const NIVEIS_SEVERIDADE: SeverityLevel[] = ['LEVE', 'MODERADO', 'SEVERO']

export const ROTULO_SEVERIDADE: Record<SeverityLevel, string> = {
  LEVE: 'Leve',
  MODERADO: 'Moderado',
  SEVERO: 'Severo',
}

export const VARIANTE_SEVERIDADE: Record<SeverityLevel, 'success' | 'warning' | 'destructive'> = {
  LEVE: 'success',
  MODERADO: 'warning',
  SEVERO: 'destructive',
}
