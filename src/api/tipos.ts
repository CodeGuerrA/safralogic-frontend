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
  /** Ponto do talhão no mapa (WGS 84); nulo até o técnico marcar. Base do índice de vegetação. */
  latitude?: number | null
  longitude?: number | null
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
  /** Colheita lançada na safra; ausente ou null até o primeiro lançamento. */
  harvestedBags?: number | null
  harvestedAreaHectares?: number | null
  salePricePerBag?: number | null
  /** Preço esperado da saca, digitado antes da colheita; dá o ponto de equilíbrio da safra em andamento. */
  expectedSalePricePerBag?: number | null
}

/**
 * Conta econômica da safra (Embrapa, Circular Técnica 102). Todo número pode
 * vir null: sem colheita, sem preço ou sem custo nas operações, o servidor não
 * inventa valor.
 */
export interface ResultadoDaSafra {
  cycleId: number
  name: string
  culture: string
  startDate: string
  endDate: string | null
  status: StatusCiclo
  totalCost: number | null
  operationsWithoutCost: number
  areaHectares: number | null
  harvestedBags: number | null
  salePricePerBag: number | null
  costPerHectare: number | null
  productivityBagsPerHectare: number | null
  costPerBag: number | null
  grossRevenue: number | null
  operationalProfit: number | null
  profitabilityPercent: number | null
  breakEvenBagsPerHectare: number | null
  expectedSalePricePerBag: number | null
  /** Qual preço o ponto de equilíbrio usou; null quando ele não foi calculado. */
  breakEvenPriceSource: 'HARVEST' | 'EXPECTED' | null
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
  /** O que foi feito, escrito ao finalizar; fica depois de reabrir. Nulo se nunca finalizada. */
  completionNotes: string | null
  /**
   * Custo informado à mão (serviço, combustível, mão de obra, máquina), em R$. Nulo = não
   * informado. Não inclui os insumos do estoque: esses o servidor soma sozinho ao finalizar.
   */
  custo?: number | null
  /** Avaliação do ZARC na gravação do plantio; ausente nas outras operações. */
  zarc?: ZarcDaOperacao | null
}

/** Estado da leitura automática do laudo pelo backend. */
export type StatusExtracao = 'PENDING' | 'EXTRACTED' | 'FAILED' | 'REVIEWED'

/**
 * Conferência da camada lida do laudo. Na camada vale o mais grave:
 * OUT_OF_RANGE (valor fora da faixa plausível) > DIVERGENT (índice recalculado
 * não bate com o impresso) > OK > NOT_POSSIBLE.
 */
export type StatusConferencia = 'OK' | 'DIVERGENT' | 'NOT_POSSIBLE' | 'OUT_OF_RANGE'

/** Atributos com faixa plausível no backend (PlausibleRange), na ordem de exibição. */
export type AtributoComFaixa =
  | 'PH_WATER'
  | 'SMP_INDEX'
  | 'CALCIUM'
  | 'MAGNESIUM'
  | 'POTASSIUM'
  | 'SODIUM'
  | 'ALUMINUM'
  | 'POTENTIAL_ACIDITY'
  | 'CLAY'
  | 'TEXTURE_SUM'
  | 'ORGANIC_MATTER'
  | 'BASE_SATURATION'
  | 'ALUMINUM_SATURATION'

/** Unidade em que o número impresso cairia dentro da faixa: pista de unidade lida errada. */
export type UnidadeSuspeita = 'MMOLC_DM3' | 'MG_DM3' | 'G_KG'

/** Teor que o agrônomo pode corrigir na revisão (EditableLayerField no backend). */
export type CampoRevisavel =
  | 'CALCIUM'
  | 'MAGNESIUM'
  | 'POTASSIUM'
  | 'SODIUM'
  | 'ALUMINUM'
  | 'POTENTIAL_ACIDITY'
  | 'CLAY_PERCENT'
  | 'PH_WATER'
  | 'SMP_INDEX'
  | 'ORGANIC_MATTER'
  | 'PHOSPHORUS'

/** Extrator do P ou do K como o laudo diz (NutrientExtractor): OTHER é dito e fora da lista. */
export type ExtratorDoLaudo =
  'RESIN' | 'MEHLICH_1' | 'MEHLICH_3' | 'BRAY_1' | 'OTHER' | 'UNKNOWN'

/** Unidade da MO como impressa (OrganicMatterUnit no backend). */
export type UnidadeMateriaOrganica = 'G_DM3' | 'PERCENT' | 'G_KG' | 'DAG_KG'

/** Unidade em que o laudo imprime um teor (LayerReadingUnit no backend). */
export type UnidadeDoLaudo = 'CMOLC_DM3' | 'MMOLC_DM3' | 'MG_DM3' | 'PERCENT' | 'G_KG'

/** Um teor como o laudo imprime: o número exato e a unidade, sem reconversão. */
export interface LeituraDoLaudo {
  field: CampoRevisavel
  value: number
  unit: UnidadeDoLaudo
}

/** Campo corrigido na revisão, com o que tinha sido lido. */
export interface CampoCorrigido {
  field: CampoRevisavel
  /** Na unidade canônica; ausente quando o laudo não trazia o teor. */
  originalValue?: number
  /** O que a IA leu, como impresso; ausente em laudos lidos antes disso. */
  originalReadingValue?: number
  originalReadingUnit?: UnidadeDoLaudo
}

/**
 * Valor lido do laudo fora da faixa plausível. value, minimum e maximum vêm na
 * unidade canônica (cmolc/dm³, %, g/dm³).
 */
export interface ValorForaDaFaixa {
  attribute: AtributoComFaixa
  value: number
  minimum: number
  maximum: number
  suspectedUnits: UnidadeSuspeita[]
}

export type IndiceConferido =
  'SUM_OF_BASES' | 'TOTAL_CEC' | 'BASE_SATURATION' | 'ALUMINUM_SATURATION'

/**
 * Conferência de um índice impresso no laudo contra o recalculado dos teores
 * lidos. Valores ausentes quando o laudo não imprime o índice ou faltam teores.
 */
export interface ConferenciaIndice {
  index: IndiceConferido
  calculated?: number | null
  declared?: number | null
  divergencePct?: number | null
  status: StatusConferencia
}

export interface AnaliseSolo {
  id: number
  fieldId: number
  fileName: string
  /** Chave do objeto no MinIO — usada para montar a URL de download/preview do PDF. */
  objectKey: string
  /** Ausente nas análises enviadas antes da leitura automática existir. */
  extractionStatus?: StatusExtracao
  labName?: string
  /** ISO datetime */
  createdAt: string
  /** ISO datetime; ausente enquanto ninguém revisou a leitura. */
  reviewedAt?: string
}

/**
 * Uma profundidade do laudo, com os teores já normalizados pelo backend:
 * cátions em cmolc/dm³ e argila em %. O frontend não converte nada.
 */
export interface CamadaAnalise {
  /** Id da camada: é por ele que a revisão corrige a linha. */
  id: number
  /** Ordem da linha no laudo — sempre existe. */
  rowIndex: number
  /** Identificação da amostra, quando o laudo trabalha por amostra e não por profundidade. */
  sampleLabel?: string
  /** Ausentes em laudo que não informa profundidade (comum no Sul). */
  depthFromCm?: number
  depthToCm?: number
  /** Talhão desta amostra no laudo com várias amostras (EXT-09); ausente se não ligada. */
  fieldId?: number | null
  /** A profundidade foi informada ao ligar a amostra, não impressa no laudo. */
  depthFromLink?: boolean | null
  calcium?: number
  magnesium?: number
  potassium?: number
  sodium?: number
  aluminum?: number
  potentialAcidity?: number
  clayPercent?: number
  phWater?: number
  /** Índice SMP — só laudos do RS e de SC trazem. */
  smpIndex?: number
  /** MO como impressa; a unidade vem em organicMatterUnit (ausente nas camadas lidas antes da EXT-07). */
  organicMatter?: number
  organicMatterUnit?: UnidadeMateriaOrganica | null
  /** P em mg/dm³ nas camadas lidas depois da EXT-07 (com phosphorusMethod). */
  phosphorus?: number
  phosphorusMethod?: ExtratorDoLaudo | null
  potassiumMethod?: ExtratorDoLaudo | null
  phCacl2?: number | null
  /** S e micronutrientes em mg/dm³; nulos quando o laudo imprime em outra unidade. */
  sulfur?: number | null
  boron?: number | null
  copper?: number | null
  iron?: number | null
  manganese?: number | null
  zinc?: number | null
  sandPercent?: number | null
  siltPercent?: number | null
  /** Página do PDF em que a linha está (EXT-05); ausente nas camadas lidas antes. */
  pageNumber?: number | null
  /** Rótulo da linha como impresso ("0-20 cm", "122913/19"). */
  sourceRowLabel?: string | null
  consistencyStatus?: StatusConferencia
  maxDivergencePct?: number
  /** Detalhe por índice; ausente nas camadas extraídas antes desta conferência. */
  indexChecks?: ConferenciaIndice[]
  /** Valores fora da faixa plausível; vazio quando todos estão na faixa, ausente em camadas antigas. */
  outOfRangeValues?: ValorForaDaFaixa[]
  /** Campos corrigidos na revisão; vazio se nada foi corrigido. */
  editedFields?: CampoCorrigido[]
  /** Teores como impressos no laudo; vazio nas camadas lidas antes disso. */
  readings?: LeituraDoLaudo[]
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
  cycleId?: number | null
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

/** Um dia da previsão; qualquer medida pode faltar (o provedor nem sempre cobre os 16 dias). */
export interface DiaPrevisao {
  /** ISO date (AAAA-MM-DD). */
  date: string
  windSpeedKmh: number | null
  precipitationMm: number | null
  precipitationProbabilityPercent: number | null
  humidityPercent: number | null
  maxTemperatureCelsius: number | null
  minTemperatureCelsius: number | null
}

/** Previsão de 16 dias da fazenda. UNAVAILABLE chega com HTTP 200 e o motivo em `reason`. */
export interface PrevisaoFazenda {
  farmId: number
  availability: 'AVAILABLE' | 'UNAVAILABLE'
  /** Instante ISO em que o servidor buscou a previsão. */
  fetchedAt: string
  reason: string | null
  days: DiaPrevisao[]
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
  cycleId?: number | null
  type: TipoRelatorio
  observation: string | null
  useAi: boolean
  fileName: string
  generatedByName: string
  createdAt: string
  /** O PDF só abre em READY; o pedido nasce GENERATING e a montagem roda no servidor em segundo plano. */
  status: SituacaoRelatorio
  /** Só em FAILED: por que o PDF não saiu. */
  failureCode?: MotivoFalhaRelatorio | null
}

/** Para quem o e-mail do relatório vai (sempre o produtor dono) e o PDF que segue anexado. */
export interface RascunhoEmailRelatorio {
  recipientName: string
  recipientEmail: string
  attachmentFileName: string
  attachmentSizeBytes: number
  farmName: string
  /** Nulo no relatório sem talhão. */
  fieldName: string | null
}

export interface CorpoEmailRelatorio {
  subject: string
  message: string
}

/** O e-mail como o servidor monta: o mesmo HTML e texto do envio. */
export interface PreviaEmailRelatorio {
  subject: string
  html: string
  text: string
}

export interface EnvioEmailRelatorio {
  recipientName: string
  recipientEmail: string
}

export type SituacaoRelatorio = 'GENERATING' | 'READY' | 'FAILED'
export type MotivoFalhaRelatorio =
  'GENERATION_ERROR' | 'STORAGE_UNAVAILABLE' | 'SYSTEM_BUSY' | 'INTERRUPTED'

export const ROTULO_SITUACAO_RELATORIO: Record<SituacaoRelatorio, string> = {
  GENERATING: 'Gerando',
  READY: 'Pronto',
  FAILED: 'Falhou',
}

/**
 * O texto de cada motivo (ReportFailureCode do backend). Só GENERATION_ERROR não se resolve pedindo
 * de novo: os mesmos dados montariam o mesmo PDF quebrado.
 */
export const MOTIVO_FALHA_RELATORIO: Record<
  MotivoFalhaRelatorio,
  { texto: string; repetir: boolean }
> = {
  GENERATION_ERROR: { texto: 'Os dados do talhão não formaram o PDF.', repetir: false },
  STORAGE_UNAVAILABLE: {
    texto: 'O arquivo não foi guardado. Peça de novo.',
    repetir: true,
  },
  SYSTEM_BUSY: { texto: 'O sistema estava ocupado. Peça de novo.', repetir: true },
  INTERRUPTED: { texto: 'O servidor reiniciou no meio. Peça de novo.', repetir: true },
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
  /** false = o tipo de operação não tem regra de clima (risks vazio não é "favorável"). Ausente em servidor antigo: tratar como true. */
  rulesApplied?: boolean
  reason: string | null
  risks: RiscoClimaticoItem[]
  forecast: PrevisaoResumo | null
}

// ── Janela de plantio (ZARC) ──────────────────────────────────────────────
// Zoneamento Agrícola de Risco Climático: o risco de perda do plantio em cada um
// dos 36 decêndios do ano. 0 é "sem indicação de plantio"; 20, 30 e 40 são o
// risco, em %. Fonte: Tábua de Risco do MAPA (dados abertos).

export type EstadoJanelaPlantio =
  | 'AVAILABLE'
  | 'SOURCE_NOT_LOADED'
  | 'CROP_NOT_SET'
  | 'CROP_NOT_ZONED'
  | 'MUNICIPALITY_NOT_FOUND'
  | 'SOIL_DATA_MISSING'
  /** Arenoso demais (argila abaixo de 10% ou AD abaixo de 0,34): sem tipo nem classe no ZARC. */
  | 'SOIL_NOT_ZONABLE'
  | 'NO_WINDOW'
  /** Só na avaliação de uma data: a janela existe, mas não tem o grupo de cultivar pedido. */
  | 'CYCLE_NOT_IN_WINDOW'

export type RiscoZarc = 0 | 20 | 30 | 40

export interface GrupoSoloZarc {
  code: number
  label: string
}

export interface CicloDaJanela {
  cycleCode: number
  /** "Grupo I", "Perene": o ciclo da cultivar no ZARC. */
  cycleLabel: string
  /** 36 posições. Convenção do sistema: dec1 é de 1 a 10 de janeiro (o dicionário do MAPA não diz as datas). */
  decendios: RiscoZarc[]
}

export interface CulturaDaJanela {
  /** Nome da cultura na tábua do ZARC ("Milho 2ª Safra"). */
  crop: string
  /** "2026/2027", ou "PERENE". */
  safra: string
  /** "Port.398_de_11-11-2026". */
  ordinance: string
  soilGroup: GrupoSoloZarc
  cycles: CicloDaJanela[]
}

export interface JanelaPlantio {
  status: EstadoJanelaPlantio
  cropText: string | null
  municipality: { ibgeCode: number; name: string; uf: string } | null
  /** LAB_REPORT: calculado do laudo do talhão; INFORMED: escolhido na tela; SAVED: escolhido e salvo no talhão. */
  soilSource: 'LAB_REPORT' | 'INFORMED' | 'SAVED' | null
  crops: CulturaDaJanela[]
  soilOptions: GrupoSoloZarc[]
  /** Manejo e nível usados na consulta; ausente em servidor antigo. */
  profile?: PerfilZarc
  /** Manejos que a tábua tem para a cultura e o município; ausente em servidor antigo (sem escolha na tela). */
  managementOptions?: ManejoZarc[]
  /** Níveis de manejo que a tábua tem; ausente em servidor antigo. */
  managementLevels?: NivelManejoZarc[]
  /** Plano de plantio da safra ativa; ausente quando ela não tem plano. */
  plan?: PlanoDePlantio
  /**
   * Em SOIL_DATA_MISSING, o que falta do laudo: nenhum laudo do talhão traz a argila (NO_LAB_TEXTURE), ou o
   * laudo traz a argila sem o silte e a areia (MISSING_FRACTIONS). Nulo nos demais casos, ausente em servidor antigo.
   */
  soilDataGap?: 'NO_LAB_TEXTURE' | 'MISSING_FRACTIONS' | null
  /** De qual laudo veio a classe AD (granulometria); nulo quando o grupo não veio de laudo, ausente em servidor antigo. */
  availableWaterSource?: FonteDoSolo | null
  /** De qual laudo veio a argila; nulo quando o grupo não veio de laudo, ausente em servidor antigo. */
  claySource?: FonteDoSolo | null
}

/** O laudo de solo de onde saiu um dado do grupo de solo. `reportDate` é 'yyyy-MM-dd'. */
export interface FonteDoSolo {
  soilAnalysisId: number
  fileName: string | null
  reportDate: string | null
}

export type ManejoZarc = 'SEQUEIRO' | 'IRRIGADO'
export type NivelManejoZarc = 1 | 2 | 3 | 4

/** Manejo do talhão no ZARC. `saved` false: ainda não escolhido, o servidor assume o padrão. */
export interface PerfilZarc {
  management: ManejoZarc
  managementLevel: NivelManejoZarc | null
  /** Cod_Solo do grupo de solo salvo no talhão; nulo sem solo salvo, ausente em servidor antigo. */
  soilCode?: number | null
  saved: boolean
}

export type SituacaoAvaliacaoZarc = 'IN_WINDOW' | 'OUT_OF_WINDOW' | 'UNAVAILABLE' | 'PLAN_MISSING'

/** O veredito do ZARC para uma data de plantio e um grupo de cultivar. Quem decide é o servidor. */
export interface AvaliacaoZarc {
  status: SituacaoAvaliacaoZarc
  decendio: number | null
  /** 0 = fora da janela. */
  riskPercent: number | null
  ordinance: string | null
  safra: string | null
  cultivarCycleCode: number | null
  management: ManejoZarc
  managementLevel: number | null
  /** O talhão não tem nível informado e o servidor usou o NM1. */
  managementLevelAssumed: boolean
  /** Só em UNAVAILABLE: o motivo, no vocabulário da janela. */
  reason: EstadoJanelaPlantio | null
}

export interface PlanoDePlantio {
  cycleId: number
  cultivarCycleCode: number
  /** ISO date. */
  plannedPlantingDate: string
  evaluation: AvaliacaoZarc
}

/** O que o ZARC disse na hora de lançar o plantio; só em operação de plantio. */
export interface ZarcDaOperacao {
  status: SituacaoAvaliacaoZarc
  decendio: number | null
  riskPercent: number | null
  ordinance: string | null
  safra: string | null
  cultivarCycleCode: number | null
  managementLevel: number | null
  /** ISO datetime. */
  evaluatedAt: string
}

// ── Calculadora agronômica ────────────────────────────────────────────────
// Os valores viajam como string para não perder a escala decidida pelo backend
// (uma dose de "3.00 t/ha" não pode virar 3 na tela — a escala faz parte da
// recomendação agronômica).

export type UnidadeCation = 'CMOLC_DM3' | 'MMOLC_DM3'
/** Unidade do potássio: as dos demais teores ou mg/dm³ (o laudo do Cerrado traz o K em mg/dm³). */
export type UnidadePotassio = UnidadeCation | 'MG_DM3'
export type UnidadeArgila = 'PERCENT' | 'G_KG'
export type CicloCultura = 'ANNUAL' | 'PERENNIAL'
export type IndicacaoGessagem = 'RECOMMENDED' | 'NOT_RECOMMENDED' | 'UNDETERMINED'

export type MetodoAgronomico =
  | 'SOIL_FERTILITY_INDICES'
  | 'LIMING_BASE_SATURATION'
  | 'LIMING_SMP_INDEX'
  | 'GYPSUM_CLAY_CONTENT'
  | 'CATION_BALANCE'
  | 'LIMING_ALUMINUM_CALCIUM_MAGNESIUM'
  | 'GYPSUM_BOLETIM_100'

/** Os dois manuais de gesso: a CT 32 (Cerrado) e o Boletim 100 (SP). */
export type MetodoGesso = Extract<
  MetodoAgronomico,
  'GYPSUM_CLAY_CONTENT' | 'GYPSUM_BOLETIM_100'
>

export const ROTULO_METODO: Record<MetodoAgronomico, string> = {
  SOIL_FERTILITY_INDICES: 'Índices do solo',
  LIMING_BASE_SATURATION: 'Calagem (saturação por bases)',
  LIMING_SMP_INDEX: 'Calagem (índice SMP)',
  GYPSUM_CLAY_CONTENT: 'Gessagem (Circular Técnica 32)',
  CATION_BALANCE: 'Balanço de cátions',
  LIMING_ALUMINUM_CALCIUM_MAGNESIUM: 'Calagem (Al e Ca+Mg, 5ª Aproximação)',
  GYPSUM_BOLETIM_100: 'Gessagem (Boletim 100, SP)',
}

export const ROTULO_INDICACAO_GESSAGEM: Record<IndicacaoGessagem, string> = {
  RECOMMENDED: 'Gessagem indicada',
  NOT_RECOMMENDED: 'Gessagem não indicada',
  UNDETERMINED: 'Indicação indefinida',
}

/** Valor numérico do backend que pode chegar como número ou texto, ou faltar. */
type ValorOpcional = number | string | null

/**
 * Passo da conta passo a passo: fórmula, números do laudo substituídos, resultado e
 * fonte. Vem pronto do backend, em pt-BR, com o valor exato antes da seta quando
 * há arredondamento ("0,375 → 0,38"); o frontend só exibe, nunca recalcula.
 */
export interface PassoCalculo {
  label: string
  formula: string
  substitution: string
  /** Ausente em passo sem número (indicação do gesso, conversão de unidades). */
  result?: ValorOpcional
  unit?: string | null
  /** Ausente quando o passo é só aritmética, como o total da área. */
  reference?: string | null
}

/** Como o calcário será aplicado (CALC-04); ausente = 0-20 cm em área total. */
export interface AplicacaoCalcario {
  incorporationDepthCm?: number
  coveredSurfacePercent?: number
}

/** Aplicação usada no cálculo e os fatores de QC = NC × SC/100 × PF/20. */
export interface AplicacaoCalcarioResultado {
  incorporationDepthCm: number | string
  coveredSurfacePercent: number | string
  depthFactor: number | string
  surfaceFactor: number | string
}

/** Manual que sustenta o cálculo — vem junto com cada resultado. */
export interface ReferenciaMetodo {
  code: MetodoAgronomico
  name: string
  formula: string
  source: string
  assumptions: string[]
}

export interface AmostraSolo {
  calcium: number
  magnesium: number
  potassium: number
  sodium?: number | null
  aluminum?: number | null
  potentialAcidity: number
  unit: UnidadeCation
  /**
   * Unidade própria do potássio quando difere da dos teores (o laudo do Cerrado traz K em
   * mg/dm³). Ausente: a mesma de `unit`. O backend converte; o front envia o número como veio.
   * Só índices, balanço, calagem V% e calagem Al/Ca+Mg recebem; SMP e gesso, não.
   */
  potassiumUnit?: UnidadePotassio
}

export interface IndicesFertilidade {
  sumOfBases: string
  /**
   * Ausentes quando o laudo não separa o alumínio trocável (padrão IAC/SP).
   * O backend roda com `spring.jackson.default-property-inclusion=non_null`,
   * então a chave não vem na resposta — não vem como null.
   */
  effectiveCec?: string | null
  totalCec: string
  baseSaturation: string
  aluminumSaturation?: string | null
  aluminumSaturationClass?: string | null
  aluminumSaturationDescription?: string | null
  /** PST: ausente quando o laudo não informa o sódio. */
  sodiumSaturation?: string | null
  sodiumSaturationClass?: string | null
  sodiumSaturationDescription?: string | null
  steps?: PassoCalculo[]
  method: ReferenciaMetodo
}

export type ClasseBalancoCations = 'BELOW_RANGE' | 'ADEQUATE' | 'ABOVE_RANGE'

export const ROTULO_CLASSE_BALANCO: Record<ClasseBalancoCations, string> = {
  BELOW_RANGE: 'Abaixo da faixa',
  ADEQUATE: 'Adequado',
  ABOVE_RANGE: 'Acima da faixa',
}

/**
 * Um indicador do balanço de cátions. `value`, `interpretation` e
 * `interpretationDescription` ficam ausentes quando o divisor é zero (Mg ou K
 * iguais a zero na amostra); nesse caso vem `reason`. A faixa adequada vem
 * sempre, para o agrônomo conferir a leitura.
 */
export interface IndicadorBalancoCations {
  value?: ValorOpcional
  interpretation?: ClasseBalancoCations | null
  interpretationDescription?: string | null
  adequateLowerBound: number | string
  adequateUpperBound: number | string
  reason?: string | null
  /** Fonte da faixa que classificou o valor (Tabela 5A ou balanço teórico ideal). */
  reference?: string | null
}

export interface BalancoCations {
  calciumMagnesiumRatio: IndicadorBalancoCations
  calciumPotassiumRatio: IndicadorBalancoCations
  magnesiumPotassiumRatio: IndicadorBalancoCations
  calciumPlusMagnesiumPotassiumRatio: IndicadorBalancoCations
  calciumSaturation: IndicadorBalancoCations
  magnesiumSaturation: IndicadorBalancoCations
  potassiumSaturation: IndicadorBalancoCations
  /** Participação do K pela Tabela 5A do Cerrado (2 a 3%), além do balanço ideal (2 a 5%). */
  potassiumSaturationCerrado?: IndicadorBalancoCations
  steps?: PassoCalculo[]
  method: ReferenciaMetodo
}

/** Preço do corretivo (CALC-10), em R$ por tonelada; o frete é opcional. */
export interface PrecoProduto {
  pricePerTon: number
  freightPerTon?: number | null
}

/** Custo da correção em reais, na escala do backend ("1011.60"). */
export interface CustoCorrecao {
  pricePerTon: string
  freightPerTon?: string | null
  /** Preço posto na propriedade: produto + frete. */
  deliveredPricePerTon: string
  /** (preço posto) × 100 / PRNT; só no calcário. */
  effectiveTonCost?: string | null
  costPerHectare: string
  /** Ausente sem área. */
  totalCost?: string | null
}

export interface RecomendacaoCalagem {
  currentBaseSaturation: string
  targetBaseSaturation: string
  totalCec: string
  correctionFactor: string
  /** NC do manual: 0-20 cm, área total, já corrigida pelo PRNT. */
  referenceDosePerHectareTons?: string
  application?: AplicacaoCalcarioResultado
  /** Quantidade a aplicar, depois do ajuste de profundidade e superfície. */
  dosePerHectareTons: string
  /** Ausente quando a área não é informada (campo omitido pelo backend). */
  totalTons?: string | null
  regionWarning?: string | null
  /** Ausente sem preço informado. */
  cost?: CustoCorrecao | null
  steps?: PassoCalculo[]
  method: ReferenciaMetodo
}

export interface RecomendacaoGessagem {
  dosePerHectareKg: string
  /** Ausente quando a área não é informada (campo omitido pelo backend). */
  totalKg?: string | null
  recommendation: IndicacaoGessagem
  recommendationReason: string
  regionWarning?: string | null
  /** Ausente sem preço informado. */
  cost?: CustoCorrecao | null
  steps?: PassoCalculo[]
  method: ReferenciaMetodo
}

export interface EntradaCalagem {
  sample: AmostraSolo
  targetBaseSaturation: number
  limestonePrnt: number
  areaHectares?: number | null
  application?: AplicacaoCalcario
  stateUf?: string
  /** Preço do produto para o custo; ausente sem preço. */
  price?: PrecoProduto
}

export interface EntradaGessagem {
  clayContent: number
  clayUnit: UnidadeArgila
  cropCycleType: CicloCultura
  subsurfaceAluminumSaturation?: number | null
  subsurfaceCalcium?: number | null
  calciumUnit?: UnidadeCation | null
  areaHectares?: number | null
  /** UF da propriedade, para o aviso quando o método não é o da região. */
  stateUf?: string
  /** Preço do produto para o custo; ausente sem preço. */
  price?: PrecoProduto
}

/**
 * Gesso pelo Boletim 100 (IAC): a mesma argila e a mesma camada de 20–40 cm da CT 32,
 * sem o ciclo anual/perene; a cultura só muda o limite de alumínio (nula: critério geral).
 */
export interface EntradaGessagemBoletim100 {
  clayContent: number
  clayUnit: UnidadeArgila
  crop?: string | null
  subsurfaceAluminumSaturation?: number | null
  subsurfaceCalcium?: number | null
  calciumUnit?: UnidadeCation | null
  areaHectares?: number | null
  stateUf?: string
  /** Preço do produto para o custo; ausente sem preço. */
  price?: PrecoProduto
}

/** Cultura que o Boletim 100 trata à parte na indicação do gesso. */
export interface CulturaGessoBoletim100 {
  code: string
  label: string
  /** Saturação por Al de 20–40 cm acima da qual o gesso é indicado, em %. */
  maxAluminumSaturation: string
}

/** Registro do histórico: entrada, resultado e a metodologia do dia do cálculo. */
export interface CalculoAgronomico {
  id: number
  fieldId: number
  cycleId?: number | null
  method: MetodoAgronomico
  methodName: string
  formula: string
  source: string
  input: Record<string, unknown>
  result: Record<string, unknown>
  /** Premissas do método no dia; ausentes nos cálculos gravados antes da CALC-11. */
  assumptions?: string[] | null
  /** Laudo e camada de onde vieram os teores; ausente com teores digitados. */
  reportOrigin?: string | null
  /** Gerado pelo diagnóstico automático do laudo (INT-02). */
  generatedAutomatically?: boolean
  createdBy: string
  createdAt: string
}

/** pH em água de referência, conforme a cultura (Tabela 5.1 do manual RS/SC, 2016). */
export type PhAlvo = 'PH_5_5' | 'PH_6_0' | 'PH_6_5'

export const ROTULO_PH_ALVO: Record<PhAlvo, string> = {
  PH_5_5: 'pH 5,5',
  PH_6_0: 'pH 6,0',
  PH_6_5: 'pH 6,5',
}

export interface CalagemSmpRequest {
  smpIndex: number
  targetPh: PhAlvo
  limestonePrnt: number
  areaHectares?: number
  /** UF da propriedade, para o aviso quando o método não é o da região. */
  stateUf?: string
  application?: AplicacaoCalcario
  /** MO em %: com o Al e SMP acima de 6,3, dá a dose de solo pouco tamponado. */
  organicMatterPercent?: number | null
  /** Al trocável, na unidade dos teores. */
  aluminum?: number | null
  aluminumUnit?: UnidadeCation
  /** Preço do produto para o custo; ausente sem preço. */
  price?: PrecoProduto
}

/** Dose de solo pouco tamponado pelas equações de MO e Al (manual RS/SC, item 5.2.1). */
export interface CalagemSoloPoucoTamponado {
  organicMatterPercent: string
  aluminumCmolc: string
  /** NC da equação (PRNT 100%, 0–20 cm); zero quando a conta dá negativa. */
  requirementTons: string
  referenceDosePerHectareTons: string
  dosePerHectareTons: string
  totalTons?: string | null
}

/** Números em texto, na escala que o backend decidiu ("5.00", não 5). */
export interface CalagemSmp {
  smpIndex: string
  targetPh: string
  tabulatedDoseTons: string
  limestonePrnt: string
  correctionFactor: string
  referenceDosePerHectareTons?: string
  application?: AplicacaoCalcarioResultado
  dosePerHectareTons: string
  totalTons?: string | null
  regionWarning?: string | null
  /** Solo pouco tamponado (SMP acima de 6,3): a tabela pode subestimar a dose. Ausente quando não se aplica. */
  lowBufferWarning?: string | null
  /** Profundidade menor que 20 cm: lembra a regra do plantio direto (Tabela 5.3). */
  noTillWarning?: string | null
  /** Ausente sem SMP acima de 6,3 ou sem MO e Al. */
  lowBuffer?: CalagemSoloPoucoTamponado | null
  /** Ausente sem preço informado. */
  cost?: CustoCorrecao | null
  steps?: PassoCalculo[]
  method: ReferenciaMetodo
}

/** Região de manual da UF (SoilRegion do backend) e os métodos de calagem que ela indica. */
export interface RegiaoManual {
  region: 'SOUTH' | 'CERRADO' | 'MINAS_GERAIS' | 'SAO_PAULO' | 'UNDEFINED'
  /** O método padrão da região; ausente quando a região é indefinida. */
  limingMethod?: MetodoAgronomico | null
  /** Todos os métodos que o manual da região indica, o padrão primeiro (MG tem dois). */
  acceptedLimingMethods?: MetodoAgronomico[]
  /** O manual de gesso calibrado para a região; ausente no Sul e fora das listas. */
  gypsumMethod?: MetodoGesso | null
}

/**
 * O que a cultura do talhão preenche na calculadora, pelo manual da região (CALC-09).
 * Cada valor vem com a fonte; sem valor, vem o motivo. O PRNT nunca vem daqui.
 */
export interface PadroesDaCultura {
  /** Cultura reconhecida; ausente quando o texto do cadastro não é uma da tabela. */
  crop?: string | null
  cropLabel?: string | null
  liming?: {
    /** RS/SC: pH de referência da Tabela 5.1. */
    targetPh?: PhAlvo | null
    /** Cerrado, SP e MG: V2 em %. */
    targetBaseSaturation?: number | null
    /** MG: a linha do Quadro 8.1, que dá também o mt e o X. */
    limingCrop?: CulturaCalagem | null
    source: string
    note?: string | null
  } | null
  limingReason?: string | null
  gypsum?: {
    cropCycleType?: CicloCultura | null
    cycleSource?: string | null
    cycleReason?: string | null
    boletim100Crop: string
    boletim100Source: string
  } | null
}

/** O que o diagnóstico do laudo gravou no histórico e o que ficou pendente (INT-02). */
export interface DiagnosticoLaudo {
  generated: { method: MetodoAgronomico; calculationId: number; layer: string }[]
  pending: string[]
}

/** Classe de um atributo da camada pelo manual da região (INT-01). */
export interface ClasseDoAtributo {
  attribute:
    'CALCIUM' | 'MAGNESIUM' | 'POTASSIUM' | 'BASE_SATURATION' | 'ALUMINUM_SATURATION'
  /** Nome do atributo para a tela, com a sigla: "Potássio (K)". */
  label: string
  status: 'AVAILABLE' | 'NOT_AVAILABLE'
  /** Valor comparado com a tabela, na unidade dela; sem classe, o guardado, quando existe. */
  value?: number | null
  unitSymbol?: string | null
  /** Nome da classe como o manual escreve ("Adequado", "Bom"). */
  className?: string | null
  /** Posição da classe na escala, a partir de 1. */
  position?: number | null
  /** As classes da tabela, em ordem. */
  scale: string[]
  source?: string | null
  /** O que foi assumido para classificar (extrator, profundidade, conversão). */
  assumptions: string[]
  /** Por que não há classe. */
  reason?: string | null
}

/** Uma dose de adubação (INT-03): mínimo = máximo quando o manual dá um número. */
export interface DoseAdubacao {
  nutrient: 'N' | 'P2O5' | 'K2O' | 'S'
  nutrientLabel: string
  stage: string
  minimum?: number | null
  maximum?: number | null
  source?: string | null
  note?: string | null
  /** Por que não há dose. */
  reason?: string | null
}

export interface AdubacaoCamada {
  region?: string | null
  manual?: string | null
  crop?: string | null
  cropLabel?: string | null
  doses: DoseAdubacao[]
  assumptions: string[]
}

export interface PedidoAdubacao {
  expectedYield: number
  croppingOrder?: 'FIRST' | 'SECOND' | null
  previousCrop?: 'LEGUME' | 'MIXED_OR_FALLOW' | 'GRASS' | null
}

export interface InterpretacaoCamada {
  region: RegiaoManual['region']
  /** Nome completo do manual da região (título, edição, editores, editora e ano). */
  manual?: string | null
  attributes: ClasseDoAtributo[]
}

/** Uma linha do Quadro 8.1 da 5ª Aproximação (CFSEMG, 1999). */
export interface CulturaCalagem {
  code: string
  label: string
  group: string
  /** mt: saturação por Al máxima tolerada, %. */
  maxAluminumSaturation: number
  /** X: Ca+Mg exigido, cmolc/dm³. */
  requiredCalciumMagnesium: number | string
  /** Ve: saturação por bases esperada, %. */
  targetBaseSaturation: number
  /** Limite de calcário por aplicação; ausente quando o manual não limita. */
  maxDosePerApplicationTons?: ValorOpcional
  note?: string | null
}

/** Calagem pela neutralização do Al e elevação de Ca+Mg (5ª Aproximação, MG). */
export interface EntradaCalagemMg {
  sample: AmostraSolo
  /** Argila da camada de 0–20 cm, na unidade do laudo (o backend converte). */
  clayContent?: number | null
  clayUnit?: UnidadeArgila
  remainingPhosphorus?: number | null
  maxAluminumSaturation: number
  requiredCalciumMagnesium: number
  limestonePrnt: number
  areaHectares?: number | null
  application?: AplicacaoCalcario
  crop?: string | null
  stateUf?: string
  /** Preço do produto para o custo; ausente sem preço. */
  price?: PrecoProduto
}

/** Números em texto, na escala que o backend decidiu. */
export interface CalagemMg {
  bufferCapacity: string
  bufferCapacitySource: 'REMAINING_PHOSPHORUS' | 'CLAY'
  effectiveCec: string
  maxAluminumSaturation: string
  requiredCalciumMagnesium: string
  /** CA: correção da acidez, no mínimo zero. */
  acidityCorrectionTons: string
  /** CD: correção da deficiência de Ca e Mg, no mínimo zero. */
  deficiencyCorrectionTons: string
  /** NC = CA + CD, PRNT 100%. */
  requirementTons: string
  limestonePrnt: string
  correctionFactor: string
  referenceDosePerHectareTons?: string
  application?: AplicacaoCalcarioResultado
  dosePerHectareTons: string
  totalTons?: string | null
  crop?: CulturaCalagem | null
  cropWarnings?: string[]
  regionWarning?: string | null
  /** Ausente sem preço informado. */
  cost?: CustoCorrecao | null
  steps?: PassoCalculo[]
  method: ReferenciaMetodo
}

/**
 * Faixa plausível de um atributo do laudo (PlausibleRange do backend), na unidade
 * pedida para os teores de carga. Fora dela o valor é atípico e merece conferência;
 * não é erro garantido e não bloqueia o cálculo.
 */
export interface FaixaPlausivel {
  attribute: AtributoComFaixa
  minimum: string
  maximum: string
}

// ── Vigor da lavoura (NDVI) ────────────────────────────────────────────────

/** Situação da resposta; qualquer coisa diferente de AVAILABLE nunca quer dizer "lavoura saudável". */
export type DisponibilidadeVigor =
  'AVAILABLE' | 'DISABLED' | 'NO_LOCATION' | 'UNAVAILABLE'

/**
 * Qualidade da imagem sobre o quadrado lido. CLEAR: metade ou mais dos pixels sem nuvem; CLOUDY: menos da
 * metade; UNRELIABLE: menos de 4 pixels com dado. Só CLEAR entra na leitura.
 */
export type QualidadeImagem = 'CLEAR' | 'CLOUDY' | 'UNRELIABLE'

export interface ImagemVigor {
  /** ISO date */
  date: string
  ndvi: number
  evi: number
  quality: QualidadeImagem
  /** Quantos pixels de 10 m entraram na média (os sem nuvem, quando CLEAR). */
  pixels: number
}

export interface PeriodoVigor {
  label: string
  start: string
  end: string
  /** true enquanto parte das imagens ainda está sendo lida pelo servidor. */
  partial: boolean
  scenesTotal: number
  scenesRead: number
  /** Imagens que o provedor recusou ou não entregou; perguntar de novo na hora não melhora. */
  scenesFailed: number
  observations: ImagemVigor[]
}

/** O quadrado que o satélite leu em volta do ponto do talhão. O servidor faz a conta; a tela só desenha. */
export interface AreaLidaVigor {
  /** Lado do quadrado, em metros. */
  sideMeters: number
  south: number
  west: number
  north: number
  east: number
}

export interface SerieVigor {
  availability: DisponibilidadeVigor
  reason: string | null
  source: { name: string; resolutionMeters: number }
  /** Nulo quando a resposta não é AVAILABLE. */
  readingArea: AreaLidaVigor | null
  current: PeriodoVigor | null
  previous: PeriodoVigor | null
  generatedAt: string
}

// ── Alertas e lembretes ────────────────────────────────────────────────────

export type TipoAlerta =
  | 'OVERDUE_OPERATION'
  | 'WEATHER_RISK'
  | 'SOIL_REPORT_EXPIRED'
  | 'ZARC_PLANTING_OUT_OF_WINDOW'

export type GravidadeAlerta = 'HIGH' | 'MEDIUM'

export interface Alerta {
  id: number
  type: TipoAlerta
  severity: GravidadeAlerta
  /** Frase pronta, em português, escrita pelo servidor; não leva os dias de atraso (eles envelhecem: vão em `daysLate`). */
  message: string
  farmId: number | null
  farmName: string | null
  fieldId: number | null
  fieldName: string | null
  /** Vazio no alerta de laudo, que não nasce de uma operação. */
  operationId: number | null
  /** Dia da operação ou do laudo, ISO (AAAA-MM-DD). */
  referenceDate: string | null
  /** Dias de atraso contados hoje pelo servidor; só no alerta de operação atrasada. */
  /** Ausente quando nulo: o servidor omite campo nulo (spring.jackson.default-property-inclusion=non_null). */
  daysLate?: number | null
  read: boolean
  resolved: boolean
  readAt: string | null
  resolvedAt: string | null
  createdAt: string
}

// ── Estoque de insumos ─────────────────────────────────────────────────────

export type UnidadeInsumo = 'KG' | 'T' | 'L' | 'BAG' | 'UNIT'

export const ROTULO_UNIDADE: Record<UnidadeInsumo, string> = {
  KG: 'kg',
  T: 't',
  L: 'L',
  BAG: 'saca',
  UNIT: 'unidade',
}

export type GrupoInsumo =
  'SEED' | 'FERTILIZER' | 'SOIL_CORRECTIVE' | 'PESTICIDE' | 'OTHER'

export const ROTULO_GRUPO: Record<GrupoInsumo, string> = {
  SEED: 'Sementes',
  FERTILIZER: 'Fertilizantes',
  SOIL_CORRECTIVE: 'Corretivos',
  PESTICIDE: 'Defensivos',
  OTHER: 'Outros',
}

export const GRUPOS_INSUMO = Object.keys(ROTULO_GRUPO) as GrupoInsumo[]
export const UNIDADES_INSUMO = Object.keys(ROTULO_UNIDADE) as UnidadeInsumo[]

/** Situação escrita na tela: "Abaixo do mínimo", "Sem saldo" ou "Em estoque". */
export type SituacaoEstoque = 'OK' | 'BELOW_MINIMUM' | 'OUT_OF_STOCK'

export interface Insumo {
  id: number
  /** A fazenda dona do depósito: o estoque é por fazenda. */
  farmId: number
  nome: string
  grupo: GrupoInsumo
  unidade: UnidadeInsumo
  saldo: number
  /** Custo médio ponderado de cada unidade, em R$. */
  custoMedio: number
  /** Saldo vezes custo médio, em R$. */
  valorEmEstoque: number
  /** Abaixo dele a tela avisa; nulo quando não foi definido. */
  minimo: number | null
  situacao: SituacaoEstoque
}

export type TipoLancamento = 'ENTRY' | 'OUTPUT' | 'ADJUSTMENT' | 'REVERSAL'

/** Uma linha do extrato do insumo. A quantidade leva sinal: a saída vem negativa. */
export interface Lancamento {
  id: number
  insumoId: number
  tipo: TipoLancamento
  quantidade: number
  custoUnitario: number
  /** Com sinal, em R$. */
  custoTotal: number
  /** ISO date. */
  data: string
  operacaoId: number | null
  /** A operação de onde a saída veio; nula em compra e ajuste, e quando a operação foi excluída (o `operacaoId` fica). */
  operacao: ResumoDaOperacao | null
  /** No estorno, o lançamento de saída que ele desfez. */
  estornaId: number | null
  observacao: string | null
}

/** O bastante de uma operação para dizer de onde veio um lançamento e levar até ela. */
export interface ResumoDaOperacao {
  id: number
  tipo: TipoOperacao
  /** ISO date. */
  data: string
  talhaoId: number
  talhaoNome: string
}

/** Uma linha de "Insumos usados" da operação, com o que a tela mostra do estoque. */
export interface InsumoDaOperacao {
  insumoId: number
  nome: string
  unidade: UnidadeInsumo | null
  quantidade: number
  /** Saldo de hoje do insumo. */
  saldo: number | null
  /** O que falta para a baixa; 0 quando o saldo cobre ou quando já baixou. */
  falta: number
  custoUnitario: number
  /** Quantidade vezes custo unitário, em R$. */
  custo: number
  /** A baixa já aconteceu (operação finalizada). */
  baixado: boolean
}
