import {
  Bell,
  CalendarClock,
  CloudRain,
  FlaskConical,
  Sprout,
  type LucideIcon,
} from 'lucide-react'
import type { Alerta, GravidadeAlerta, TipoAlerta } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'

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
  WEATHER_RISK: {
    rotulo: 'Risco climático',
    icone: CloudRain,
    rotuloAcao: 'Abrir operação',
  },
  SOIL_REPORT_EXPIRED: {
    rotulo: 'Laudo de solo vencido',
    icone: FlaskConical,
    rotuloAcao: 'Abrir laudos',
  },
  ZARC_PLANTING_OUT_OF_WINDOW: {
    rotulo: 'Plantio fora da janela do ZARC',
    icone: Sprout,
    rotuloAcao: 'Abrir operação',
  },
}

/** Tipo que o servidor passou a mandar e o front ainda não conhece: a lista continua de pé. */
const TIPO_DESCONHECIDO: ConfigDoTipo = {
  rotulo: 'Alerta',
  icone: Bell,
  rotuloAcao: 'Abrir',
}

export function configDoTipo(tipo: TipoAlerta): ConfigDoTipo {
  return (CONFIG_DO_TIPO as Partial<Record<string, ConfigDoTipo>>)[tipo] ?? TIPO_DESCONHECIDO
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

/** O nome do talhão, ou o aviso de que ele foi excluído: é o "onde" da primeira linha do alerta. */
export function talhaoDoAlerta(alerta: Alerta): string {
  return alerta.fieldName ?? 'Talhão excluído'
}

/**
 * A segunda linha do alerta: o dado que decide, sem repetir o que a primeira já disse.
 * Atraso diz os dias; laudo diz a data dele; clima usa a frase do servidor, que é onde mora o risco
 * ("Vento acima de 10 km/h prejudica a pulverização"). A fazenda fecha a linha, exceto no clima.
 */
export function detalheDoAlerta(alerta: Alerta): string {
  let detalhe: string | null = null
  if (alerta.daysLate !== null) {
    detalhe = `${alerta.daysLate} ${alerta.daysLate === 1 ? 'dia' : 'dias'} de atraso`
  } else if (alerta.type === 'SOIL_REPORT_EXPIRED' && alerta.referenceDate) {
    detalhe = `Laudo de ${formatarData(alerta.referenceDate)}`
  } else if (alerta.type === 'WEATHER_RISK') {
    // A frase do servidor já diz o risco e o que ele ameaça; a fazenda já vem no nome do talhão.
    return alerta.message.replace(/\.$/, '')
  } else if (alerta.type === 'ZARC_PLANTING_OUT_OF_WINDOW' && alerta.referenceDate) {
    detalhe = `Plantio em ${formatarData(alerta.referenceDate)}`
  } else if (alerta.referenceDate) {
    detalhe = `Operação em ${formatarData(alerta.referenceDate)}`
  }
  return [detalhe, alerta.farmName].filter(Boolean).join(', ')
}

/** Plural de cada tipo, para a linha do grupo: "3 operações atrasadas". */
export const PLURAL_DO_TIPO: Record<TipoAlerta, string> = {
  OVERDUE_OPERATION: 'operações atrasadas',
  WEATHER_RISK: 'riscos climáticos',
  SOIL_REPORT_EXPIRED: 'laudos de solo vencidos',
  ZARC_PLANTING_OUT_OF_WINDOW: 'plantios fora da janela do ZARC',
}

export function pluralDoTipo(tipo: TipoAlerta): string {
  return (PLURAL_DO_TIPO as Partial<Record<string, string>>)[tipo] ?? 'alertas'
}

/** A partir de quantos alertas do mesmo tipo a lista do sino os junta numa linha só. */
export const MINIMO_PARA_AGRUPAR = 3

export type EntradaDaLista =
  | { readonly tipo: 'alerta'; readonly alerta: Alerta }
  | {
      readonly tipo: 'grupo'
      readonly tipoAlerta: TipoAlerta
      readonly alertas: Alerta[]
    }

/**
 * Junta os alertas do mesmo tipo quando há MINIMO_PARA_AGRUPAR ou mais, para a lista não crescer
 * sem fim. O grupo ocupa o lugar do primeiro alerta do tipo, então a ordem do servidor (não lidos
 * primeiro, depois os mais recentes) continua valendo; tipo com poucos alertas fica em linhas soltas.
 */
export function agruparAlertas(
  alertas: readonly Alerta[],
  minimo: number = MINIMO_PARA_AGRUPAR,
): EntradaDaLista[] {
  const porTipo = new Map<TipoAlerta, Alerta[]>()
  for (const alerta of alertas) {
    const doTipo = porTipo.get(alerta.type)
    if (doTipo) doTipo.push(alerta)
    else porTipo.set(alerta.type, [alerta])
  }

  const entradas: EntradaDaLista[] = []
  const jaAgrupados = new Set<TipoAlerta>()
  for (const alerta of alertas) {
    const doTipo = porTipo.get(alerta.type) ?? []
    if (doTipo.length < minimo) {
      entradas.push({ tipo: 'alerta', alerta })
    } else if (!jaAgrupados.has(alerta.type)) {
      jaAgrupados.add(alerta.type)
      entradas.push({ tipo: 'grupo', tipoAlerta: alerta.type, alertas: doTipo })
    }
  }
  return entradas
}

/**
 * O que a linha do grupo mostra: os dois primeiros talhões ("Talhão 01, Talhão 02"), quantos mais há
 * ("e mais 1", numa peça à parte para a tela não quebrar o número sozinho), os não lidos e a pior gravidade.
 */
export function resumoDoGrupo(alertas: readonly Alerta[]) {
  const nomes = [...new Set(alertas.map(talhaoDoAlerta))]
  return {
    nomes: nomes.slice(0, 2),
    restantes: Math.max(nomes.length - 2, 0),
    naoLidos: alertas.filter((a) => !a.read).length,
    urgente: alertas.some((a) => a.severity === 'HIGH'),
  }
}

/** "3 alertas não lidos": o texto que o leitor de tela lê no lugar do número do sino. */
export function textoNaoLidos(quantidade: number): string {
  if (quantidade === 0) return 'nenhum alerta não lido'
  return quantidade === 1 ? '1 alerta não lido' : `${quantidade} alertas não lidos`
}
