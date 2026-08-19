/**
 * Tipos do domínio, derivados dos Request/Response do backend Spring
 * (lidos da fonte em safralogic-backend) e dos mapeamentos que o sistema
 * anterior já fazia em js/services/modules/.
 *
 * Quando o backend estiver acessível, `npm run api:types` gera o schema a
 * partir de /v3/api-docs e estes tipos passam a ser conferidos contra ele —
 * qualquer divergência vira erro de compilação (ADR-2).
 */

export interface Produtor {
  id: number
  name: string
  document: string
  whatsapp: string
  email: string
}

export interface Fazenda {
  id: number
  producerId: number
  name: string
  city: string | null
  state: string | null
  /** Vem pronto do backend (FarmResponse.fieldCount) — não conte no cliente. */
  fieldCount: number
  latitude: number | null
  longitude: number | null
}

export interface Talhao {
  id: number
  farmId: number
  name: string
  area: number
  crop: string | null
  soilType: string
}

export type StatusCiclo = 'ACTIVE' | 'COMPLETED'

export interface Ciclo {
  id: number
  fieldId: number
  name: string
  culture: string
  /** ISO date, ex: 2025-10-01 */
  startDate: string
  /** null enquanto ativo */
  endDate: string | null
  status: StatusCiclo
}

/** Enum do backend. A UI mostra o rótulo em português. */
export type TipoOperacao =
  'PLANTING' | 'SPRAYING' | 'FERTILIZING' | 'HARVESTING' | 'LIMING' | 'OTHER'

export const ROTULO_OPERACAO: Record<TipoOperacao, string> = {
  PLANTING: 'Plantio',
  SPRAYING: 'Pulverização',
  FERTILIZING: 'Adubação',
  HARVESTING: 'Colheita',
  LIMING: 'Calagem',
  OTHER: 'Outro',
}

export type StatusOperacao = 'PENDING' | 'COMPLETED'

export interface Operacao {
  id: number
  fieldId: number
  /** String no backend (OperationResponse.cycleId), não número. */
  cycleId: string | null
  type: TipoOperacao
  status: StatusOperacao
  /** ISO date, ex: 2026-08-13 */
  date: string
  /** HH:MM, já sem os segundos que o backend manda */
  hora: string
  produto: string | null
  dosagem: string | null
  area: number | null
  equipamento: string | null
  operador: string | null
  /** Só para Colheita. */
  variedadeCultura: string | null
  estimativaProdutividade: number | null
  umidadeGraos: number | null
  destino: string | null
}

export interface AnaliseSolo {
  id: number
  fieldId: number
  fileName: string
  /** Chave do objeto no MinIO — usada para montar a URL de download/preview do PDF. */
  objectKey: string
  /** ISO datetime */
  createdAt: string
}

export type TipoItemBiblioteca = 'PEST' | 'DISEASE' | 'DEFICIENCY'

export const ROTULO_TIPO_BIBLIOTECA: Record<TipoItemBiblioteca, string> = {
  PEST: 'Praga',
  DISEASE: 'Doença',
  DEFICIENCY: 'Deficiência',
}

/** Item da Biblioteca Agrícola (catálogo de pragas/doenças/deficiências). */
export interface ItemBiblioteca {
  id: number
  name: string
  type: TipoItemBiblioteca
}

export type SeverityLevel = 'LEVE' | 'MODERADO' | 'SEVERO'

export interface DiagnosticoItem {
  id: number
  name: string
  type: TipoItemBiblioteca
  nivel: SeverityLevel
}

export type StatusVisita = 'OPEN' | 'FINALIZED'

export interface Visita {
  id: number
  fieldId: number
  cycleId: number | null
  title: string
  /** ISO date */
  date: string
  /** HH:MM, já sem os segundos que o backend manda. Definido automaticamente na criação. */
  horaInicio: string
  /** ISO date, null enquanto OPEN. Definido automaticamente ao finalizar. */
  dataFim: string | null
  /** HH:MM, null enquanto OPEN. Definido automaticamente ao finalizar. */
  horaFim: string | null
  diagnostico: string
  atividades: string
  proximasEtapas: string
  /** ObjectKeys das fotos no MinIO — usar `urlFotoVisita` para montar a URL. */
  fotos: string[]
  status: StatusVisita
  diagnosticItems: DiagnosticoItem[]
  createdAt: string
  updatedAt: string
}

export type TipoRelatorio = 'visit' | 'management' | 'full-season'

export const ROTULO_TIPO_RELATORIO: Record<TipoRelatorio, string> = {
  visit: 'Relatório de Visita Técnica',
  management: 'Relatório de Manejo',
  'full-season': 'Relatório de Safra Completa',
}

export interface Relatorio {
  id: number
  farmId: number
  fieldId: number
  cycleId: number | null
  type: TipoRelatorio
  observation: string | null
  useAi: boolean
  fileName: string
  generatedByName: string
  createdAt: string
}

/** AVAILABLE = previsão obtida; NO_FORECAST = data fora da janela do provedor; UNAVAILABLE = geocodificação/provedor falhou. */
export type DisponibilidadePrevisao = 'AVAILABLE' | 'NO_FORECAST' | 'UNAVAILABLE'
export type NivelRisco = 'HIGH' | 'MEDIUM'

export interface RiscoClimaticoItem {
  level: NivelRisco
  message: string
}

export interface PrevisaoResumo {
  windSpeedKmh: number
  precipitationMm: number
  precipitationProbabilityPercent: number
  humidityPercent: number
  maxTemperatureCelsius: number
  minTemperatureCelsius: number
}

export interface RiscoClimatico {
  availability: DisponibilidadePrevisao
  /** Só true quando availability === 'AVAILABLE' e risks está vazio — nunca ler risks vazio como seguro sem checar availability. */
  safe: boolean
  reason: string | null
  risks: RiscoClimaticoItem[]
  forecast: PrevisaoResumo | null
}
