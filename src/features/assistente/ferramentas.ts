import {
  Atom,
  BookOpen,
  Brain,
  Calculator,
  Calendar,
  CalendarPlus,
  ChartColumn,
  ChartPie,
  CirclePlus,
  ClipboardCheck,
  ClipboardList,
  Eye,
  FileText,
  FlaskConical,
  Gavel,
  GraduationCap,
  History,
  Info,
  Layers,
  MapPin,
  Microscope,
  Mountain,
  Pencil,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Sprout,
  Tractor,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface InfoFerramenta {
  nome: string
  icone: LucideIcon
  textoCarregando: string
}

/**
 * O que o chat mostra quando o backend usa uma ferramenta que este mapa ainda não conhece: um nome
 * genérico em português, nunca o nome técnico (em inglês) da ferramenta.
 */
const FERRAMENTA_PADRAO: InfoFerramenta = {
  nome: 'Consulta ao sistema',
  icone: Settings,
  textoCarregando: 'Consultando…',
}

/**
 * Nome de cada ferramenta do assistente como a pessoa lê no chat: expressão nominal em português,
 * com só a primeira letra maiúscula ("Edição de talhão"). As ferramentas que gravam só preparam
 * a proposta (a gravação espera o Confirmar do cartão), por isso o texto diz "Preparando".
 * Portado de `legacy/js/components/ai-chat-widget.js:16-69` (TOOL_MAP).
 */
const MAPA_FERRAMENTAS: Record<string, InfoFerramenta> = {
  // Análise de solo e cálculos agronômicos
  callOcrWorker: { nome: 'Leitura de imagem', icone: Eye, textoCarregando: 'Lendo os dados da imagem…' },
  callAgronomicExpert: { nome: 'Cálculo agronômico', icone: Calculator, textoCarregando: 'Fazendo os cálculos…' },
  callReviewerAgent: { nome: 'Revisão técnica', icone: ClipboardCheck, textoCarregando: 'Revisando o laudo…' },
  calcular_necessidade_calagem: { nome: 'Calagem por saturação de bases', icone: FlaskConical, textoCarregando: 'Calculando a calagem…' },
  calcular_calagem_al_ca_mg: { nome: 'Calagem por alumínio', icone: FlaskConical, textoCarregando: 'Calculando a calagem…' },
  recomendar_calcario: { nome: 'Recomendação de calcário', icone: Mountain, textoCarregando: 'Recomendando o calcário…' },
  calcular_gessagem: { nome: 'Gessagem', icone: Layers, textoCarregando: 'Calculando a gessagem…' },
  calcular_saturacao_bases: { nome: 'Saturação por bases', icone: ChartPie, textoCarregando: 'Calculando a saturação por bases…' },
  calcular_relacao_ca_mg: { nome: 'Relação cálcio e magnésio', icone: Scale, textoCarregando: 'Calculando a relação Ca:Mg…' },
  recomendar_adubacao_npk: { nome: 'Adubação NPK', icone: Sprout, textoCarregando: 'Calculando a adubação…' },
  interpretar_analise_solo: { nome: 'Interpretação da análise de solo', icone: Microscope, textoCarregando: 'Interpretando a análise…' },
  interpretar_micronutrientes: { nome: 'Micronutrientes', icone: Atom, textoCarregando: 'Interpretando os micronutrientes…' },
  sequential_thinking: { nome: 'Planejamento da resposta', icone: Brain, textoCarregando: 'Planejando a análise…' },
  listSoilAnalysesByField: { nome: 'Análises de solo do talhão', icone: Microscope, textoCarregando: 'Buscando as análises…' },
  extractSoilAnalysisData: { nome: 'Leitura do laudo de solo', icone: FileText, textoCarregando: 'Lendo o laudo…' },

  // Consultas técnicas
  consultarEspecialistaManejo: { nome: 'Recomendação de manejo', icone: GraduationCap, textoCarregando: 'Consultando as diretrizes da Embrapa…' },
  consultarLegislacaoAgrofit: { nome: 'Registro no MAPA', icone: Gavel, textoCarregando: 'Consultando o Agrofit…' },
  searchAgroKnowledge: { nome: 'Base técnica da Embrapa', icone: Sprout, textoCarregando: 'Consultando a base da Embrapa…' },
  searchProdutosFormulados: { nome: 'Defensivos registrados', icone: ShieldCheck, textoCarregando: 'Consultando o Agrofit…' },

  // Cadastros
  getBaseContext: { nome: 'Leitura dos cadastros', icone: Info, textoCarregando: 'Lendo os seus cadastros…' },
  listProducers: { nome: 'Consulta de produtores', icone: Users, textoCarregando: 'Buscando os produtores…' },
  createProducer: { nome: 'Cadastro de produtor', icone: UserPlus, textoCarregando: 'Preparando o cadastro do produtor…' },
  updateProducer: { nome: 'Edição de produtor', icone: Pencil, textoCarregando: 'Preparando a edição do produtor…' },
  getFarms: { nome: 'Consulta de fazendas', icone: Tractor, textoCarregando: 'Buscando as fazendas…' },
  createFarm: { nome: 'Cadastro de fazenda', icone: Tractor, textoCarregando: 'Preparando o cadastro da fazenda…' },
  updateFarm: { nome: 'Edição de fazenda', icone: Pencil, textoCarregando: 'Preparando a edição da fazenda…' },
  listFields: { nome: 'Consulta de talhões', icone: MapPin, textoCarregando: 'Buscando os talhões…' },
  createField: { nome: 'Cadastro de talhão', icone: CirclePlus, textoCarregando: 'Preparando o cadastro do talhão…' },
  updateField: { nome: 'Edição de talhão', icone: Pencil, textoCarregando: 'Preparando a edição do talhão…' },

  // Operações e agenda
  listOperationsByFieldName: { nome: 'Operações do talhão', icone: History, textoCarregando: 'Buscando as operações do talhão…' },
  listScheduledOperations: { nome: 'Agenda de operações', icone: Calendar, textoCarregando: 'Consultando a agenda…' },
  listScheduledOperationsByUserId: { nome: 'Agenda de operações', icone: Calendar, textoCarregando: 'Consultando a agenda…' },
  createOperationByFieldName: { nome: 'Agendamento de operação', icone: CalendarPlus, textoCarregando: 'Preparando o agendamento…' },
  searchPendingOperationsByField: { nome: 'Operações pendentes', icone: Search, textoCarregando: 'Buscando as operações pendentes…' },
  rescheduleOperation: { nome: 'Remarcação de operação', icone: Calendar, textoCarregando: 'Preparando a remarcação…' },
  getOperationLogs: { nome: 'Histórico de operações', icone: History, textoCarregando: 'Buscando o histórico…' },

  // Visitas
  listVisitsByField: { nome: 'Visitas do talhão', icone: ClipboardList, textoCarregando: 'Buscando as visitas…' },
  editVisit: { nome: 'Edição de visita', icone: Pencil, textoCarregando: 'Preparando a edição da visita…' },
  getVisitLogs: { nome: 'Histórico de visitas', icone: History, textoCarregando: 'Buscando o histórico…' },

  // Safra
  getSeasonResult: { nome: 'Resultado da safra', icone: ChartColumn, textoCarregando: 'Calculando o resultado da safra…' },

  getUserGuide: { nome: 'Guia de uso', icone: BookOpen, textoCarregando: 'Montando o guia de uso…' },
}

export function obterInfoFerramenta(nomeTecnico: string): InfoFerramenta {
  return MAPA_FERRAMENTAS[nomeTecnico] ?? FERRAMENTA_PADRAO
}
