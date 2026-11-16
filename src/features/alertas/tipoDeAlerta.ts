import { CalendarClock, CloudRain, FlaskConical, type LucideIcon } from 'lucide-react'
import type { Alerta, GravidadeAlerta, TipoAlerta } from '@/api/tipos'

interface ConfigDoTipo {
  readonly rotulo: string
  readonly icone: LucideIcon
  /** O que o botão do alerta diz que vai abrir. */
  readonly rotuloAcao: string
}

/** Texto e ícone por tipo: o tipo é sempre dito em palavras, a cor e o ícone só ajudam. */
export const CONFIG_DO_TIPO: Record<TipoAlerta, ConfigDoTipo> = {
  OVERDUE_OPERATION: {
    rotulo: 'Operação atrasada',
    icone: CalendarClock,
    rotuloAcao: 'Abrir operação',
  },
  WEATHER_RISK: { rotulo: 'Risco climático', icone: CloudRain, rotuloAcao: 'Abrir operação' },
  SOIL_REPORT_EXPIRED: {
    rotulo: 'Laudo de solo vencido',
    icone: FlaskConical,
    rotuloAcao: 'Abrir laudos',
  },
}

export const ROTULO_GRAVIDADE: Record<GravidadeAlerta, string> = {
  HIGH: 'Urgente',
  MEDIUM: 'Atenção',
}

/**
 * Para onde o alerta leva. Não há endereço de uma operação sozinha: o lugar dela é a aba de
 * operações do talhão, e o laudo mora na aba de laudos. Sem talhão (excluído), não há destino.
 */
export function destinoDoAlerta(alerta: Alerta): string | null {
  if (alerta.fieldId == null) return null
  const aba = alerta.type === 'SOIL_REPORT_EXPIRED' ? 'laudos' : 'operacoes'
  return `/talhoes/${alerta.fieldId}?aba=${aba}`
}

/** "Talhão Norte, Fazenda Boa Vista": o onde do alerta, com o que existir. */
export function ondeDoAlerta(alerta: Alerta): string {
  return [alerta.fieldName, alerta.farmName].filter(Boolean).join(', ')
}

/** "3 alertas não lidos": o texto que o leitor de tela lê no lugar do número do sino. */
export function textoNaoLidos(quantidade: number): string {
  if (quantidade === 0) return 'nenhum alerta não lido'
  return quantidade === 1 ? '1 alerta não lido' : `${quantidade} alertas não lidos`
}
