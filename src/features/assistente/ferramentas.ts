import {
  Atom,
  BookOpen,
  Brain,
  Calculator,
  Calendar,
  CalendarPlus,
  ChartPie,
  CirclePlus,
  ClipboardCheck,
  Eye,
  FileText,
  FlaskConical,
  Gavel,
  GraduationCap,
  History,
  Layers,
  MapPin,
  Microscope,
  Mountain,
  Network,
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

const FERRAMENTA_PADRAO: InfoFerramenta = { nome: '', icone: Settings, textoCarregando: 'Executando…' }

/**
 * Portado de `legacy/js/components/ai-chat-widget.js:16-69` (TOOL_MAP),
 * ícones Font Awesome trocados por lucide-react. O backend pode introduzir
 * ferramenta nova sem avisar o frontend — por isso `obterInfoFerramenta`
 * sempre cai num fallback genérico em vez de quebrar.
 */
const MAPA_FERRAMENTAS: Record<string, InfoFerramenta> = {
  callOcrWorker: { nome: 'Extração Visual (OCR)', icone: Eye, textoCarregando: 'Extraindo dados da imagem…' },
  callAgronomicExpert: { nome: 'Cérebro Agronômico', icone: Calculator, textoCarregando: 'Processando cálculos…' },
  callReviewerAgent: { nome: 'Revisão Técnica', icone: ClipboardCheck, textoCarregando: 'Elaborando laudo técnico…' },
  calcular_necessidade_calagem: { nome: 'Calagem (V%)', icone: FlaskConical, textoCarregando: 'Calculando calagem…' },
  calcular_calagem_al_ca_mg: { nome: 'Calagem (Al)', icone: FlaskConical, textoCarregando: 'Calculando calagem…' },
  recomendar_calcario: { nome: 'Recom. Calcário', icone: Mountain, textoCarregando: 'Recomendando calcário…' },
  calcular_gessagem: { nome: 'Gessagem', icone: Layers, textoCarregando: 'Calculando gessagem…' },
  calcular_saturacao_bases: { nome: 'Saturação Bases', icone: ChartPie, textoCarregando: 'Calculando saturação de bases…' },
  calcular_relacao_ca_mg: { nome: 'Relação Ca:Mg', icone: Scale, textoCarregando: 'Calculando relação Ca:Mg…' },
  recomendar_adubacao_npk: { nome: 'Adubação NPK', icone: Sprout, textoCarregando: 'Calculando NPK…' },
  interpretar_analise_solo: { nome: 'Análise de Solo', icone: Microscope, textoCarregando: 'Interpretando análise de solo…' },
  interpretar_micronutrientes: { nome: 'Micronutrientes', icone: Atom, textoCarregando: 'Interpretando micronutrientes…' },
  sequential_thinking: { nome: 'Raciocínio AI', icone: Brain, textoCarregando: 'Planejando análise…' },

  consultarDicionarioAgrotermos: { nome: 'Normalizando Termos', icone: BookOpen, textoCarregando: 'Normalizando termos agronômicos…' },
  consultarEspecialistaManejo: { nome: 'Especialista Manejo', icone: GraduationCap, textoCarregando: 'Consultando diretrizes Embrapa…' },
  consultarLegislacaoAgrofit: { nome: 'Auditoria MAPA', icone: Gavel, textoCarregando: 'Consultando registro MAPA/Agrofit…' },

  searchAgroKnowledge: { nome: 'Base Embrapa', icone: Sprout, textoCarregando: 'Consultando base Embrapa…' },

  searchProdutosFormulados: { nome: 'AGROFIT/MAPA', icone: ShieldCheck, textoCarregando: 'Consultando defensivos registrados…' },

  searchTermoComRelacoes: { nome: 'Mapa de Relações', icone: Network, textoCarregando: 'Construindo mapa de relações…' },

  createProducer: { nome: 'Cadastro de Produtor', icone: UserPlus, textoCarregando: 'Cadastrando produtor…' },
  createFarm: { nome: 'Cadastro de Fazenda', icone: Tractor, textoCarregando: 'Cadastrando fazenda…' },
  listProducers: { nome: 'Listar Produtores', icone: Users, textoCarregando: 'Buscando produtores…' },
  getFarms: { nome: 'Listar Fazendas', icone: Tractor, textoCarregando: 'Buscando fazendas…' },
  listFields: { nome: 'Listar Talhões', icone: MapPin, textoCarregando: 'Buscando talhões…' },
  createField: { nome: 'Cadastro de Talhão', icone: CirclePlus, textoCarregando: 'Cadastrando talhão…' },

  listOperationsByFieldName: { nome: 'Listando Operação do Talhão', icone: History, textoCarregando: 'Buscando operações do talhão…' },
  listScheduledOperationsByUserId: { nome: 'Agenda Geral', icone: Calendar, textoCarregando: 'Consultando sua agenda…' },
  createOperationByFieldName: { nome: 'Agendando Operação', icone: CalendarPlus, textoCarregando: 'Registrando agendamento…' },
  searchPendingOperationsByField: { nome: 'Buscando Agendamentos', icone: Search, textoCarregando: 'Localizando operações…' },
  rescheduleOperation: { nome: 'Reagendando Operação', icone: Calendar, textoCarregando: 'Alterando data/hora…' },

  listSoilAnalysesByField: { nome: 'Análises de Solo', icone: Microscope, textoCarregando: 'Buscando análises…' },
  extractSoilAnalysisData: { nome: 'Extração PDF Solo', icone: FileText, textoCarregando: 'Extraindo dados do PDF…' },

  getUserGuide: { nome: 'Guia do Usuário', icone: BookOpen, textoCarregando: 'Gerando guia de uso…' },
}

export function obterInfoFerramenta(nomeTecnico: string): InfoFerramenta {
  return MAPA_FERRAMENTAS[nomeTecnico] ?? { ...FERRAMENTA_PADRAO, nome: nomeTecnico }
}
