import { api, getBlob, getPagina, type Pagina } from './client'
import type {
  CorpoEmailRelatorio,
  EnvioEmailRelatorio,
  PreviaEmailRelatorio,
  RascunhoEmailRelatorio,
  Alerta,
  AmostraSolo,
  RegiaoManual,
  AnaliseSolo,
  BalancoCations,
  CalculoAgronomico,
  Ciclo,
  ResultadoDaSafra,
  EntradaCalagem,
  EntradaGessagem,
  IndicesFertilidade,
  Fazenda,
  ItemBiblioteca,
  AvaliacaoZarc,
  JanelaPlantio,
  ManejoZarc,
  NivelManejoZarc,
  PerfilZarc,
  PlanoDePlantio,
  Operacao,
  PrevisaoFazenda,
  Produtor,
  RecomendacaoCalagem,
  RecomendacaoGessagem,
  Relatorio,
  RiscoClimatico,
  SeverityLevel,
  ReferenciaMetodo,
  Talhao,
  SerieVigor,
  TipoItemBiblioteca,
  TipoOperacao,
  TipoRelatorio,
  Visita,
  CamadaAnalise,
  CampoRevisavel,
  UnidadeDoLaudo,
  CalagemSmp,
  CalagemSmpRequest,
  FaixaPlausivel,
  UnidadeCation,
  CalagemMg,
  CulturaCalagem,
  EntradaCalagemMg,
  CulturaGessoBoletim100,
  EntradaGessagemBoletim100,
  PadroesDaCultura,
  DiagnosticoLaudo,
  InterpretacaoCamada,
  AdubacaoCamada,
  PedidoAdubacao,
  GrupoInsumo,
  Insumo,
  InsumoDaOperacao,
  Lancamento,
  SituacaoEstoque,
  TipoLancamento,
  UnidadeInsumo,
} from './tipos'

/*
 * Funções por recurso. Os mapeamentos abaixo existem porque o backend e a UI
 * usam nomes diferentes para o mesmo campo — o mesmo motivo dos mapper do
 * sistema anterior, mas agora com tipo em cima.
 *
 * Simplificação herdada: o legado tinha property-service.js E farm-service.js
 * batendo no MESMO /farms ("propriedade" e "fazenda" são a mesma entidade).
 * Aqui é um módulo só.
 */

const TAMANHO_MAXIMO = 1000

// ── Produtores ─────────────────────────────────────────────────────────────

interface ProdutorApi {
  id: number
  name: string
  document?: string
  whatsapp?: string
  email?: string
}

const paraProdutor = (p: ProdutorApi): Produtor => ({
  id: p.id,
  name: p.name,
  document: p.document ?? '',
  whatsapp: p.whatsapp ?? '',
  email: p.email ?? '',
})

export async function listarProdutores(): Promise<Produtor[]> {
  const dados = await api.get<ProdutorApi[]>(`/producers?size=${TAMANHO_MAXIMO}`)
  return (dados ?? []).map(paraProdutor)
}

/** name/email/whatsapp + documento já separado em cpf XOR cnpj (ver DocumentUtils no backend). */
export interface ProdutorPayload {
  name: string
  email: string
  whatsapp?: string
  cpf?: string
  cnpj?: string
}

export async function criarProdutor(dados: ProdutorPayload): Promise<Produtor> {
  const criado = await api.post<ProdutorApi>('/producers', dados)
  return paraProdutor(criado)
}

export async function atualizarProdutor(
  id: number,
  dados: ProdutorPayload,
): Promise<Produtor> {
  const atualizado = await api.put<ProdutorApi>(`/producers/${id}`, dados)
  return paraProdutor(atualizado)
}

export async function excluirProdutor(id: number): Promise<void> {
  await api.del(`/producers/${id}`)
}

// ── Fazendas ───────────────────────────────────────────────────────────────

interface FazendaApi {
  id: number
  producerId: number
  name: string
  city?: string | null
  state?: string | null
  fieldCount?: number | null
  latitude?: number | null
  longitude?: number | null
}

const paraFazenda = (f: FazendaApi): Fazenda => ({
  id: f.id,
  producerId: f.producerId,
  name: f.name,
  city: f.city ?? null,
  state: f.state ?? null,
  fieldCount: f.fieldCount ?? 0,
  latitude: f.latitude ?? null,
  longitude: f.longitude ?? null,
})

export async function listarFazendas(): Promise<Fazenda[]> {
  const dados = await api.get<FazendaApi[]>(`/farms?size=${TAMANHO_MAXIMO}`)
  return (dados ?? []).map(paraFazenda)
}

export interface CriarFazendaPayload {
  name: string
  city: string
  state: string
  producerId: number
}

export interface AtualizarFazendaPayload {
  name: string
  city: string
  state: string
}

export async function criarFazenda(dados: CriarFazendaPayload): Promise<Fazenda> {
  const criada = await api.post<FazendaApi>('/farms', dados)
  return paraFazenda(criada)
}

export async function atualizarFazenda(
  id: number,
  dados: AtualizarFazendaPayload,
): Promise<Fazenda> {
  const atualizada = await api.put<FazendaApi>(`/farms/${id}`, dados)
  return paraFazenda(atualizada)
}

export async function excluirFazenda(id: number): Promise<void> {
  await api.del(`/farms/${id}`)
}

export interface AtualizarLocalizacaoPayload {
  latitude: number
  longitude: number
}

/**
 * PATCH dedicado, separado de atualizarFazenda (PUT): marcar a localização
 * no mapa é ação distinta de editar nome/cidade/UF — mesma separação que o
 * backend já impõe entre PATCH /farms/{id}/location e PUT /farms/{id}.
 */
export async function atualizarLocalizacaoFazenda(
  id: number,
  dados: AtualizarLocalizacaoPayload,
): Promise<Fazenda> {
  const atualizada = await api.patch<FazendaApi>(`/farms/${id}/location`, dados)
  return paraFazenda(atualizada)
}

// ── Talhões ────────────────────────────────────────────────────────────────

interface TalhaoApi {
  id: number
  farmId?: number
  propertyId?: number
  identification?: string
  name?: string
  area: number
  currentCrop?: string | null
  crop?: string | null
  soilType?: string
  latitude?: number | null
  longitude?: number | null
}

/** `identification` no backend é o `name` na UI; `farmId` aparece como `propertyId`. */
const paraTalhao = (t: TalhaoApi): Talhao => ({
  id: t.id,
  farmId: t.farmId ?? t.propertyId ?? 0,
  name: t.identification ?? t.name ?? '',
  area: t.area,
  crop: t.currentCrop ?? t.crop ?? null,
  soilType: t.soilType ?? 'Não informado',
  latitude: t.latitude ?? null,
  longitude: t.longitude ?? null,
})

export async function listarTalhoes(): Promise<Talhao[]> {
  const dados = await api.get<TalhaoApi[]>(`/fields?size=${TAMANHO_MAXIMO}`)
  return (dados ?? []).map(paraTalhao)
}

export interface CriarTalhaoPayload {
  farmId: number
  identification: string
  area: number
  currentCrop?: string
  soilType: string
}

export interface AtualizarTalhaoPayload {
  identification: string
  area: number
  currentCrop?: string
  soilType: string
}

export async function criarTalhao(dados: CriarTalhaoPayload): Promise<Talhao> {
  const criado = await api.post<TalhaoApi>('/fields', dados)
  return paraTalhao(criado)
}

export async function atualizarTalhao(
  id: number,
  dados: AtualizarTalhaoPayload,
): Promise<Talhao> {
  const atualizado = await api.put<TalhaoApi>(`/fields/${id}`, dados)
  return paraTalhao(atualizado)
}

/** PATCH dedicado: marcar o ponto no mapa é ação distinta de editar os dados do talhão (PUT). */
export async function atualizarLocalizacaoTalhao(
  id: number,
  dados: AtualizarLocalizacaoPayload,
): Promise<Talhao> {
  const atualizado = await api.patch<TalhaoApi>(`/fields/${id}/location`, dados)
  return paraTalhao(atualizado)
}

/** Série de NDVI e EVI da safra atual e da anterior (o servidor escolhe as safras). */
export async function buscarVigorDoTalhao(
  id: number,
  periodo?: { readonly from: string; readonly to: string },
): Promise<SerieVigor> {
  const busca = periodo ? `?from=${periodo.from}&to=${periodo.to}` : ''
  return api.get<SerieVigor>(`/ndvi/fields/${id}/series${busca}`)
}

export async function excluirTalhao(id: number): Promise<void> {
  await api.del(`/fields/${id}`)
}

/** Desfaz a exclusão (idempotente). As operações excluídas junto com o talhão não voltam. */
export async function restaurarTalhao(id: number): Promise<Talhao> {
  const restaurado = await api.post<TalhaoApi>(`/fields/${id}/restore`)
  return paraTalhao(restaurado)
}

// ── Ciclos ─────────────────────────────────────────────────────────────────
// Sem endpoint de listagem geral (cada ciclo pertence a um talhão) — por
// isso não entra no padrão de join no cliente dos outros recursos.

export async function listarCiclosDoTalhao(fieldId: number): Promise<Ciclo[]> {
  const dados = await api.get<Ciclo[]>(`/fields/${fieldId}/cycles`)
  return dados ?? []
}

/**
 * Nome gerado pelo backend a partir da cultura e da data. `startedOn` (AAAA-MM-DD) é o dia em que a safra
 * começou no campo; sem ele, o servidor usa hoje. 422 com mais de 24 h no futuro.
 */
export async function iniciarCiclo(fieldId: number, startedOn?: string): Promise<Ciclo> {
  return api.post<Ciclo>(
    `/fields/${fieldId}/cycles`,
    startedOn ? { startedOn } : undefined,
  )
}

/** Data de encerramento vira "hoje" automaticamente no backend. */
export async function encerrarCiclo(id: number): Promise<Ciclo> {
  return api.put<Ciclo>(`/cycles/${id}/finalize`)
}

export interface ColheitaPayload {
  /** Obrigatório, maior ou igual a zero, até 2 casas. */
  harvestedBags: number
  /** Vazio: o servidor usa a área do talhão. */
  harvestedAreaHectares?: number
  salePricePerBag?: number
}

/** Lança ou corrige a colheita da safra. 400 com CYCLE_HARVEST_AREA_EXCEEDS_FIELD: área colhida maior que o talhão. */
export async function lancarColheita(id: number, dados: ColheitaPayload): Promise<Ciclo> {
  return api.put<Ciclo>(`/cycles/${id}/harvest`, dados)
}

/** Informa ou corrige o preço esperado da saca; null apaga. 422 com a safra encerrada (só leitura). */
export async function alterarPrecoEsperado(
  id: number,
  expectedSalePricePerBag: number | null,
): Promise<Ciclo> {
  return api.patch<Ciclo>(`/cycles/${id}/expected-price`, { expectedSalePricePerBag })
}

export async function obterResultadoDaSafra(cycleId: number): Promise<ResultadoDaSafra> {
  return api.get<ResultadoDaSafra>(`/cycles/${cycleId}/result`)
}

/** Resultado de cada safra do talhão, da mais recente para a mais antiga. */
export async function listarResultadosDoTalhao(
  fieldId: number,
): Promise<ResultadoDaSafra[]> {
  const dados = await api.get<ResultadoDaSafra[]>(`/fields/${fieldId}/cycles/results`)
  return dados ?? []
}

// ── Operações ──────────────────────────────────────────────────────────────

interface OperacaoApi {
  id: number
  fieldId: number
  cycleId?: string | null
  type: Operacao['type']
  status?: string
  date: string
  /** Vem como HH:MM:SS. */
  time?: string | null
  productDescription?: string | null
  dosage?: string | null
  area?: number | null
  equipment?: string | null
  operator?: string | null
  cropVariety?: string | null
  estimatedYield?: number | null
  grainMoisture?: number | null
  destination?: string | null
  completionNotes?: string | null
  cost?: number | null
  zarc?: Operacao['zarc']
}

const paraOperacao = (o: OperacaoApi): Operacao => ({
  id: o.id,
  fieldId: o.fieldId,
  cycleId: o.cycleId ?? null,
  type: o.type,
  status: o.status === 'COMPLETED' ? 'COMPLETED' : 'PENDING',
  date: o.date,
  hora: o.time ? o.time.slice(0, 5) : '',
  produto: o.productDescription ?? null,
  dosagem: o.dosage ?? null,
  area: o.area ?? null,
  equipamento: o.equipment ?? null,
  operador: o.operator ?? null,
  variedadeCultura: o.cropVariety ?? null,
  estimativaProdutividade: o.estimatedYield ?? null,
  umidadeGraos: o.grainMoisture ?? null,
  destino: o.destination ?? null,
  completionNotes: o.completionNotes ?? null,
  custo: o.cost ?? null,
  zarc: o.zarc ?? null,
})

export async function listarOperacoes(): Promise<Operacao[]> {
  const dados = await api.get<OperacaoApi[]>(`/operations?size=${TAMANHO_MAXIMO}`)
  return (dados ?? []).map(paraOperacao)
}

/**
 * Operações de uma safra (a lista do histórico de uma safra encerrada). Exceção consciente
 * à regra de lista paginada no servidor: é o histórico de UMA safra, limitado em tamanho
 * (até `TAMANHO_MAXIMO`), e a tabela pagina no cliente.
 */
export async function listarOperacoesDaSafra(cycleId: number): Promise<Operacao[]> {
  const dados = await api.get<OperacaoApi[]>(
    `/cycles/${cycleId}/operations?size=${TAMANHO_MAXIMO}`,
  )
  return (dados ?? []).map(paraOperacao)
}

/** Operações por página na lista de custo pendente (o padrão do servidor é 1000). */
export const TAMANHO_DA_PAGINA_DE_CUSTO = 20

/**
 * Operações ativas da safra sem custo, da mais recente para a mais antiga, uma página por vez.
 * O servidor filtra (`withoutCost=true`): a tela não baixa a safra inteira para descobrir o que falta.
 */
export async function listarOperacoesSemCusto(
  cycleId: number,
  pagina: number,
): Promise<Pagina<Operacao>> {
  const resultado = await getPagina<OperacaoApi>(
    `/cycles/${cycleId}/operations?withoutCost=true&size=${TAMANHO_DA_PAGINA_DE_CUSTO}&page=${pagina}`,
  )
  return { ...resultado, itens: resultado.itens.map(paraOperacao) }
}

/**
 * Troca só o custo, também de operação finalizada (não reabre nada nem mexe no estoque).
 * `null` limpa o custo. Safra encerrada responde 422 `OPERATION_COST_CYCLE_COMPLETED`.
 */
export async function informarCustoDaOperacao(
  id: number,
  cost: number | null,
): Promise<Operacao> {
  const atualizada = await api.patch<OperacaoApi>(`/operations/${id}/cost`, { cost })
  return paraOperacao(atualizada)
}

/**
 * Corpo do create/update — `UpdateOperationRequest` exige o objeto inteiro
 * (não é PATCH), então tanto criar quanto editar mandam todos os campos.
 */
export interface OperacaoPayload {
  fieldId: number
  cycleId?: number | null
  type: Operacao['type']
  date: string
  /** HH:MM:SS */
  time: string
  area: number
  equipment?: string
  operator?: string
  productDescription?: string
  dosage?: string
  cropVariety?: string
  estimatedYield?: number
  grainMoisture?: number
  destination?: string
  /**
   * Custo em R$. Ausente mantém o que está gravado; `null` limpa; número troca
   * (`UpdateOperationRequest.cost`). Por isso quem não mexe no custo não manda o campo.
   */
  cost?: number | null
}

export async function criarOperacao(dados: OperacaoPayload): Promise<Operacao> {
  const criada = await api.post<OperacaoApi>('/operations', dados)
  return paraOperacao(criada)
}

export async function atualizarOperacao(
  id: number,
  dados: OperacaoPayload,
): Promise<Operacao> {
  const atualizada = await api.put<OperacaoApi>(`/operations/${id}`, dados)
  return paraOperacao(atualizada)
}

/** O relato do que foi feito é obrigatório: é ele que guarda o histórico da safra. */
export async function finalizarOperacao(
  id: number,
  completionNotes: string,
): Promise<Operacao> {
  const finalizada = await api.put<OperacaoApi>(`/operations/${id}/finalize`, {
    completionNotes,
  })
  return paraOperacao(finalizada)
}

/** Volta a operação finalizada para pendente, para corrigir e finalizar de novo. */
export async function reabrirOperacao(id: number): Promise<Operacao> {
  const reaberta = await api.put<OperacaoApi>(`/operations/${id}/reopen`)
  return paraOperacao(reaberta)
}

export interface ReagendamentoPayload {
  /** ISO date, ex: 2026-08-27 */
  date: string
  /** HH:MM:SS — o backend recusa sem os segundos. */
  time: string
}

/**
 * Move a operação para outra data/hora, preservando o resto.
 *
 * Endpoint separado do `atualizarOperacao` de propósito: aquele é PUT e exige o
 * objeto inteiro, então usá-lo para arrastar no calendário apagaria produto,
 * dosagem, equipamento e operador — dados que a tela do calendário nem carrega.
 */
export async function reagendarOperacao(
  id: number,
  dados: ReagendamentoPayload,
): Promise<Operacao> {
  const reagendada = await api.patch<OperacaoApi>(`/operations/${id}/reschedule`, dados)
  return paraOperacao(reagendada)
}

export async function excluirOperacao(id: number): Promise<void> {
  await api.del(`/operations/${id}`)
}

/** Desfaz a exclusão (idempotente). */
export async function restaurarOperacao(id: number): Promise<Operacao> {
  const restaurada = await api.post<OperacaoApi>(`/operations/${id}/restore`)
  return paraOperacao(restaurada)
}

// ── Análises de solo ───────────────────────────────────────────────────────
// Sem endpoint de listagem geral (cada análise pertence a um talhão), sem
// edição — só enviar PDF, listar, baixar e excluir.

export async function listarAnalisesSolo(fieldId: number): Promise<AnaliseSolo[]> {
  const dados = await api.get<AnaliseSolo[]>(`/fields/${fieldId}/soil-analyses`)
  return dados ?? []
}

/** Profundidades extraídas de um laudo. Uma requisição traz todas — sem N+1. */
export async function listarCamadasAnalise(analiseId: number): Promise<CamadaAnalise[]> {
  const dados = await api.get<CamadaAnalise[]>(`/soil-analyses/${analiseId}/layers`)
  return dados ?? []
}

/** Faixas plausíveis dos atributos do laudo; cátions e H+Al na unidade pedida. */
export async function listarFaixasPlausiveis(
  unidade: UnidadeCation,
): Promise<FaixaPlausivel[]> {
  const dados = await api.get<FaixaPlausivel[]>(
    `/soil-analyses/plausible-ranges?unit=${unidade}`,
  )
  return dados ?? []
}

export async function buscarAnaliseSolo(id: number): Promise<AnaliseSolo> {
  return api.get<AnaliseSolo>(`/soil-analyses/${id}`)
}

/**
 * Corrige (ou confirma, sem valores) uma camada lida do laudo. Cada valor vai
 * como texto, com a escala digitada ("5.20"), na unidade indicada em `unidades`;
 * campo sem unidade já está na canônica. A conversão é do backend.
 */
export async function revisarCamada(
  analiseId: number,
  camadaId: number,
  valores: Partial<Record<CampoRevisavel, string | null>>,
  unidades: Partial<Record<CampoRevisavel, UnidadeDoLaudo>>,
): Promise<CamadaAnalise> {
  return api.patch<CamadaAnalise>(`/soil-analyses/${analiseId}/layers/${camadaId}`, {
    values: valores,
    units: unidades,
  })
}

/**
 * Reprocessa a leitura do laudo (202: a leitura roda no servidor, a resposta não espera). Laudo revisado
 * só relê com `force`, e isso apaga as correções: 409 sem ele. 409 também se a leitura já está em andamento.
 */
export async function reextrairAnaliseSolo(
  analiseId: number,
  force = false,
): Promise<void> {
  await api.post(`/soil-analyses/${analiseId}/extract?force=${force}`, {})
}

export async function enviarAnaliseSolo(
  fieldId: number,
  arquivo: File,
): Promise<AnaliseSolo> {
  return api.postFile<AnaliseSolo>(`/fields/${fieldId}/soil-analyses`, 'file', arquivo)
}

export async function excluirAnaliseSolo(id: number): Promise<void> {
  await api.del(`/soil-analyses/${id}`)
}

/** PDF vem do MinIO; X-Frame-Options: DENY impede embutir a URL direto — sempre via blob. */
export async function baixarPdfAnaliseSolo(objectKey: string): Promise<Blob> {
  return getBlob(`/soil-analyses/pdf/${objectKey}`)
}

// ── Biblioteca Agrícola (catálogo de pragas/doenças/deficiências) ──────────

interface ItemBibliotecaApi {
  id: number
  name: string
  type: TipoItemBiblioteca
}

/** Usado pelo seletor de diagnóstico em Visitas — busca por nome, sem paginação de UI. */
export async function buscarBibliotecaAgricola(nome: string): Promise<ItemBiblioteca[]> {
  const query = nome.trim() ? `&name=${encodeURIComponent(nome.trim())}` : ''
  const dados = await api.get<ItemBibliotecaApi[]>(
    `/agricultural-libraries?size=50${query}`,
  )
  return dados ?? []
}

export async function listarBibliotecaAgricola(): Promise<ItemBiblioteca[]> {
  const dados = await api.get<ItemBibliotecaApi[]>(
    `/agricultural-libraries?size=${TAMANHO_MAXIMO}`,
  )
  return dados ?? []
}

export interface ItemBibliotecaPayload {
  name: string
  type: TipoItemBiblioteca
}

export async function criarItemBiblioteca(
  dados: ItemBibliotecaPayload,
): Promise<ItemBiblioteca> {
  return api.post<ItemBibliotecaApi>('/agricultural-libraries', dados)
}

export async function atualizarItemBiblioteca(
  id: number,
  dados: ItemBibliotecaPayload,
): Promise<ItemBiblioteca> {
  return api.put<ItemBibliotecaApi>(`/agricultural-libraries/${id}`, dados)
}

export async function excluirItemBiblioteca(id: number): Promise<void> {
  await api.del(`/agricultural-libraries/${id}`)
}

// ── Visitas técnicas ─────────────────────────────────────────────────────
// Sem endpoint de listagem geral (cada visita pertence a um talhão), sem
// PATCH — update é sempre o objeto inteiro. Fotos são upload separado
// (multipart, um arquivo por vez) depois de criar/atualizar a visita.

interface DiagnosticoItemApi {
  id: number
  name: string
  type: TipoItemBiblioteca
  nivel: SeverityLevel
}

interface VisitaApi {
  id: number
  fieldId: number
  cycleId?: number | null
  title: string
  date: string
  /** Vem como HH:MM:SS. */
  horaInicio?: string | null
  dataFim?: string | null
  /** Vem como HH:MM:SS. */
  horaFim?: string | null
  diagnostico?: string | null
  atividades?: string | null
  proximasEtapas?: string | null
  /** ObjectKeys no MinIO, apesar do nome sugerir URL completa. */
  fotos?: string[] | null
  status?: string
  diagnosticItems?: DiagnosticoItemApi[] | null
  createdAt: string
  updatedAt: string
}

const paraVisita = (v: VisitaApi): Visita => ({
  id: v.id,
  fieldId: v.fieldId,
  cycleId: v.cycleId ?? null,
  title: v.title,
  date: v.date,
  horaInicio: v.horaInicio ? v.horaInicio.slice(0, 5) : '',
  dataFim: v.dataFim ?? null,
  horaFim: v.horaFim ? v.horaFim.slice(0, 5) : null,
  diagnostico: v.diagnostico ?? '',
  atividades: v.atividades ?? '',
  proximasEtapas: v.proximasEtapas ?? '',
  fotos: v.fotos ?? [],
  status: v.status === 'FINALIZED' ? 'FINALIZED' : 'OPEN',
  diagnosticItems: (v.diagnosticItems ?? []).map((d) => ({
    id: d.id,
    name: d.name,
    type: d.type,
    nivel: d.nivel,
  })),
  createdAt: v.createdAt,
  updatedAt: v.updatedAt,
})

export async function listarVisitasDoTalhao(fieldId: number): Promise<Visita[]> {
  const dados = await api.get<VisitaApi[]>(
    `/fields/${fieldId}/visits?size=${TAMANHO_MAXIMO}`,
  )
  return (dados ?? []).map(paraVisita)
}

/** Visitas de uma safra encerrada: a mesma exceção consciente de `listarOperacoesDaSafra`. */
export async function listarVisitasDaSafra(cycleId: number): Promise<Visita[]> {
  const dados = await api.get<VisitaApi[]>(
    `/cycles/${cycleId}/visits?size=${TAMANHO_MAXIMO}`,
  )
  return (dados ?? []).map(paraVisita)
}

/** Filtro da lista de visitas de todos os talhões; datas ISO, ambas opcionais. */
export interface FiltroVisitas {
  from?: string
  to?: string
  fieldId?: number
}

/** Tamanho de página da lista de visitas (o padrão do backend). */
export const VISITAS_POR_PAGINA = 20

/** Visitas de todos os talhões, paginadas no servidor, da mais recente para a mais antiga. */
export async function listarVisitas(
  filtro: FiltroVisitas,
  pagina = 0,
  tamanho = VISITAS_POR_PAGINA,
): Promise<Pagina<Visita>> {
  const params = new URLSearchParams()
  if (filtro.from) params.set('from', filtro.from)
  if (filtro.to) params.set('to', filtro.to)
  if (filtro.fieldId !== undefined) params.set('fieldId', String(filtro.fieldId))
  params.set('page', String(pagina))
  params.set('size', String(tamanho))
  const resultado = await getPagina<VisitaApi>(`/visits?${params.toString()}`)
  return { ...resultado, itens: resultado.itens.map(paraVisita) }
}

export interface DiagnosticoItemPayload {
  name: string
  nivel: SeverityLevel
}

export interface CriarVisitaPayload {
  title: string
  date: string
  diagnostico?: string
  atividades?: string
  proximasEtapas?: string
  diagnosticItems: DiagnosticoItemPayload[]
}

export async function criarVisita(
  fieldId: number,
  dados: CriarVisitaPayload,
): Promise<Visita> {
  const criada = await api.post<VisitaApi>(`/fields/${fieldId}/visits`, dados)
  return paraVisita(criada)
}

export interface AtualizarVisitaPayload {
  title: string
  diagnostico: string
  atividades: string
  proximasEtapas: string
  diagnosticItems: DiagnosticoItemPayload[]
  /** ObjectKeys das fotos que permanecem — as ausentes são removidas do MinIO. */
  fotos: string[]
}

export async function atualizarVisita(
  id: number,
  dados: AtualizarVisitaPayload,
): Promise<Visita> {
  const atualizada = await api.put<VisitaApi>(`/visits/${id}`, dados)
  return paraVisita(atualizada)
}

export async function finalizarVisita(id: number): Promise<Visita> {
  const finalizada = await api.put<VisitaApi>(`/visits/${id}/finalize`)
  return paraVisita(finalizada)
}

export async function excluirVisita(id: number): Promise<void> {
  await api.del(`/visits/${id}`)
}

export async function enviarFotoVisita(visitaId: number, arquivo: File): Promise<Visita> {
  const atualizada = await api.postFile<VisitaApi>(
    `/visits/${visitaId}/photos`,
    'file',
    arquivo,
  )
  return paraVisita(atualizada)
}

/**
 * Endpoint de foto é público, mas passamos pelo cliente autenticado mesmo
 * assim (token extra não atrapalha rota permitAll) — assim o interceptor do
 * modo demo consegue simular o arquivo, o que uma tag <img src> direta não
 * permitiria (não passa pelo fetch interceptado).
 */
export async function buscarFotoVisita(objectKey: string): Promise<string> {
  const blob = await getBlob(`/visits/photos/${encodeURIComponent(objectKey)}`)
  return URL.createObjectURL(blob)
}

// ── Relatórios ───────────────────────────────────────────────────────────
// O histórico vem paginado do servidor (GET /reports/paged, 20 por página, do mais recente ao mais
// antigo). `q` busca por nome do relatório, talhão e safra, sem diferenciar maiúsculas nem acentos;
// vazio traz tudo. /generate devolve só metadado (nunca os bytes do PDF); o PDF em si é sempre
// GET /reports/{id}/pdf.

export const RELATORIOS_POR_PAGINA = 20

export async function listarRelatorios(pagina = 0, q = ''): Promise<Pagina<Relatorio>> {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  params.set('page', String(pagina))
  params.set('size', String(RELATORIOS_POR_PAGINA))
  return getPagina<Relatorio>(`/reports/paged?${params.toString()}`)
}

// ── E-mail do relatório ao produtor ──────────────────────────────────────
// O endereço nunca vai no corpo: o servidor usa o e-mail do produtor dono do relatório.

export async function buscarRascunhoEmailRelatorio(
  id: number,
): Promise<RascunhoEmailRelatorio> {
  return api.get<RascunhoEmailRelatorio>(`/reports/${id}/email`)
}

export async function buscarPreviaEmailRelatorio(
  id: number,
  corpo: CorpoEmailRelatorio,
): Promise<PreviaEmailRelatorio> {
  return api.post<PreviaEmailRelatorio>(`/reports/${id}/email/preview`, corpo)
}

/**
 * `chave` identifica este envio: o servidor devolve o resultado anterior em vez de mandar o e-mail de
 * novo se a mesma chave chegar outra vez (clique repetido, tentativa depois de um tempo esgotado).
 */
export async function enviarEmailRelatorio(
  id: number,
  corpo: CorpoEmailRelatorio,
  chave: string,
): Promise<EnvioEmailRelatorio> {
  return api.post<EnvioEmailRelatorio>(`/reports/${id}/email`, corpo, {
    'Idempotency-Key': chave,
  })
}

export interface GerarRelatorioPayload {
  farmId: number
  /** Sempre 1 elemento — o backend só persiste fieldIds[0], mesmo aceitando lista. */
  fieldIds: number[]
  cycleId: number | null
  type: TipoRelatorio
  observation?: string
  useAi: boolean
  /** Uma chave por pedido: reenviar o mesmo pedido (rede caiu, clique duplo) devolve o mesmo relatório. */
  clientRequestId: string
}

/** Responde 202 com o relatório em GENERATING: o PDF é montado em segundo plano e a lista acompanha. */
export async function gerarRelatorio(dados: GerarRelatorioPayload): Promise<Relatorio> {
  return api.post<Relatorio>('/reports/generate', dados)
}

/** PDF nunca embutido em iframe direto: X-Frame-Options: DENY — sempre via blob. */
export async function baixarPdfRelatorio(id: number): Promise<Blob> {
  return getBlob(`/reports/${id}/pdf`)
}

// ── Clima ────────────────────────────────────────────────────────────────
// Nunca lança erro em uso normal — falha de geocodificação/provedor vira
// availability: 'UNAVAILABLE' no corpo da resposta, não exceção. Não bloqueia
// o salvamento da operação, é só um veredito informativo.

export async function avaliarRiscoClimatico(
  fieldId: number,
  type: TipoOperacao,
  date: string,
): Promise<RiscoClimatico> {
  return api.get<RiscoClimatico>(
    `/weather/operation-risk?fieldId=${fieldId}&type=${type}&date=${date}`,
  )
}

/**
 * Janela de plantio do ZARC do talhão. `soilCode` escolhe o grupo de solo no lugar do
 * calculado do laudo. Faltou dado, o servidor responde 200 com o motivo em `status`.
 */
export async function obterJanelaPlantio(
  fieldId: number,
  soilCode?: number,
  perfil?: Pick<PerfilZarc, 'management' | 'managementLevel'>,
): Promise<JanelaPlantio> {
  const parametros = new URLSearchParams()
  if (soilCode !== undefined) parametros.set('soilCode', String(soilCode))
  if (perfil) {
    parametros.set('management', perfil.management)
    if (perfil.managementLevel !== null) parametros.set('managementLevel', String(perfil.managementLevel))
  }
  const consulta = parametros.size > 0 ? `?${parametros}` : ''
  return api.get<JanelaPlantio>(`/fields/${fieldId}/planting-window${consulta}`)
}

/**
 * Grava o perfil do talhão no ZARC: manejo, nível de manejo e grupo de solo. O servidor troca o
 * perfil inteiro, então quem muda só o manejo manda o `soilCode` atual (nulo tira o solo salvo).
 */
export async function salvarPerfilZarc(
  fieldId: number,
  dados: {
    management: ManejoZarc
    managementLevel: NivelManejoZarc | null
    soilCode: number | null
  },
): Promise<PerfilZarc> {
  return api.put<PerfilZarc>(`/fields/${fieldId}/zarc-profile`, dados)
}

/** O veredito do ZARC para a data e o grupo de cultivar, sem gravar nada. */
export async function avaliarPlantio(
  fieldId: number,
  date: string,
  cultivarCycleCode: number,
): Promise<AvaliacaoZarc> {
  return api.get<AvaliacaoZarc>(
    `/fields/${fieldId}/planting-window/evaluation?date=${date}&cultivarCycleCode=${cultivarCycleCode}`,
  )
}

/** Grava o plano de plantio da safra: o grupo da cultivar e a data prevista. */
export async function salvarPlanoDePlantio(
  cycleId: number,
  dados: { cultivarCycleCode: number; plannedPlantingDate: string },
): Promise<PlanoDePlantio> {
  return api.put<PlanoDePlantio>(`/cycles/${cycleId}/planting-plan`, dados)
}

// ── Calculadora agronômica ────────────────────────────────────────────────
// Dois caminhos por cálculo: o efêmero (só calcula, para a prévia na tela) e o
// que grava no histórico do talhão. Quem grava é sempre o backend, que
// recalcula a partir da entrada — o front nunca envia o resultado.

/** Fórmula, fonte e premissas de cada método, para o "Como é calculado". */
export async function listarMetodosAgronomicos(): Promise<ReferenciaMetodo[]> {
  const dados = await api.get<ReferenciaMetodo[]>('/agro-calculations/methods')
  return dados ?? []
}

export async function calcularIndicesFertilidade(
  amostra: AmostraSolo,
): Promise<IndicesFertilidade> {
  return api.post<IndicesFertilidade>(
    '/agro-calculations/soil-fertility-indices',
    amostra,
  )
}

/** Relações Ca/Mg, Ca/K, Mg/K, (Ca+Mg)/K e participação de cada cátion na CTC. */
export async function calcularBalancoCations(
  amostra: AmostraSolo,
): Promise<BalancoCations> {
  return api.post<BalancoCations>('/agro-calculations/cation-balance', amostra)
}

export async function calcularCalagem(
  dados: EntradaCalagem,
): Promise<RecomendacaoCalagem> {
  return api.post<RecomendacaoCalagem>('/agro-calculations/liming', dados)
}

/**
 * Calagem pelo índice SMP — método oficial do RS e de SC. A dose vem da
 * Tabela 5.2 do Manual de Calagem e Adubação RS/SC (2016), não de fórmula.
 */
export async function calcularCalagemSmp(dados: CalagemSmpRequest): Promise<CalagemSmp> {
  return api.post<CalagemSmp>('/agro-calculations/liming-smp', dados)
}

/** Grava a calagem pelo SMP no histórico; o backend recalcula a partir da entrada. */
/**
 * CALC-11: a camada do laudo de onde vieram os teores vai junto ao salvar, para o
 * documento do cálculo dizer a origem; teores digitados salvam sem ela.
 */
function comOrigemDoLaudo(url: string, camadaLaudoId?: number | null): string {
  return camadaLaudoId == null ? url : `${url}?soilAnalysisLayerId=${camadaLaudoId}`
}

export async function salvarCalagemSmp(
  fieldId: number,
  dados: CalagemSmpRequest,
  camadaLaudoId?: number | null,
): Promise<CalculoAgronomico> {
  return api.post<CalculoAgronomico>(
    comOrigemDoLaudo(`/fields/${fieldId}/agro-calculations/liming-smp`, camadaLaudoId),
    dados,
  )
}

export async function calcularGessagem(
  dados: EntradaGessagem,
): Promise<RecomendacaoGessagem> {
  return api.post<RecomendacaoGessagem>('/agro-calculations/gypsum', dados)
}

export async function salvarIndicesFertilidade(
  fieldId: number,
  amostra: AmostraSolo,
  camadaLaudoId?: number | null,
): Promise<CalculoAgronomico> {
  return api.post<CalculoAgronomico>(
    comOrigemDoLaudo(
      `/fields/${fieldId}/agro-calculations/soil-fertility-indices`,
      camadaLaudoId,
    ),
    amostra,
  )
}

export async function salvarBalancoCations(
  fieldId: number,
  amostra: AmostraSolo,
  camadaLaudoId?: number | null,
): Promise<CalculoAgronomico> {
  return api.post<CalculoAgronomico>(
    comOrigemDoLaudo(
      `/fields/${fieldId}/agro-calculations/cation-balance`,
      camadaLaudoId,
    ),
    amostra,
  )
}

export async function salvarCalagem(
  fieldId: number,
  dados: EntradaCalagem,
  camadaLaudoId?: number | null,
): Promise<CalculoAgronomico> {
  return api.post<CalculoAgronomico>(
    comOrigemDoLaudo(`/fields/${fieldId}/agro-calculations/liming`, camadaLaudoId),
    dados,
  )
}

export async function salvarGessagem(
  fieldId: number,
  dados: EntradaGessagem,
  camadaLaudoId?: number | null,
): Promise<CalculoAgronomico> {
  return api.post<CalculoAgronomico>(
    comOrigemDoLaudo(`/fields/${fieldId}/agro-calculations/gypsum`, camadaLaudoId),
    dados,
  )
}

/** Liga (ou desliga, com fieldId nulo) uma amostra do laudo ao talhão dela (EXT-09). */
export async function ligarAmostraAoTalhao(
  analiseId: number,
  camadaId: number,
  ligacao: {
    fieldId: number | null
    depthFromCm?: number | null
    depthToCm?: number | null
  },
): Promise<CamadaAnalise> {
  return api.put<CamadaAnalise>(
    `/soil-analyses/${analiseId}/layers/${camadaId}/field`,
    ligacao,
  )
}

/**
 * Diagnóstico do talhão a partir do laudo (INT-02): o mesmo que roda sozinho depois da
 * leitura, sob demanda. Troca os cálculos automáticos do laudo, nunca os manuais.
 */
export async function gerarDiagnosticoLaudo(
  analiseId: number,
): Promise<DiagnosticoLaudo> {
  return api.post<DiagnosticoLaudo>(`/soil-analyses/${analiseId}/diagnosis`, {})
}

/** Classes de Ca, Mg, K, V% e m% da camada pelo manual da região da fazenda (INT-01). */
export async function obterInterpretacaoCamada(
  analiseId: number,
  camadaId: number,
): Promise<InterpretacaoCamada> {
  return api.get<InterpretacaoCamada>(
    `/soil-analyses/${analiseId}/layers/${camadaId}/interpretation`,
  )
}

/** Adubação de soja ou milho da camada pelo manual da região (INT-03). */
export async function calcularAdubacaoCamada(
  analiseId: number,
  camadaId: number,
  pedido: PedidoAdubacao,
): Promise<AdubacaoCamada> {
  return api.post<AdubacaoCamada>(
    `/soil-analyses/${analiseId}/layers/${camadaId}/fertilization`,
    pedido,
  )
}

/** PDF da recomendação de um cálculo gravado, com a conta passo a passo e o bloco de assinatura (CALC-11). */
export async function baixarPdfCalculo(id: number): Promise<Blob> {
  return getBlob(`/reports/soil-calculations/${id}/pdf`)
}

/** CSV de todos os cálculos gravados do talhão, uma linha por valor (CALC-11). */
export async function baixarCsvCalculos(fieldId: number): Promise<Blob> {
  return getBlob(`/reports/fields/${fieldId}/soil-calculations/csv`)
}

/**
 * Histórico do talhão, uma página por vez: sem paginar, o backend devolvia só os 20
 * primeiros e o resto sumia da tela sem aviso.
 */
export async function listarCalculosAgronomicos(
  fieldId: number,
  pagina = 0,
  tamanho = 10,
): Promise<Pagina<CalculoAgronomico>> {
  return getPagina<CalculoAgronomico>(
    `/fields/${fieldId}/agro-calculations?page=${pagina}&size=${tamanho}`,
  )
}

/** Previsão de 16 dias da fazenda (Open-Meteo, pelo backend). */
export async function buscarPrevisaoDaFazenda(farmId: number): Promise<PrevisaoFazenda> {
  return api.get<PrevisaoFazenda>(`/weather/farms/${farmId}/forecast`)
}

export async function excluirCalculoAgronomico(id: number): Promise<void> {
  await api.del(`/agro-calculations/${id}`)
}

/** Calagem pela neutralização do Al e elevação de Ca+Mg (5ª Aproximação, MG). */
export async function calcularCalagemMg(dados: EntradaCalagemMg): Promise<CalagemMg> {
  return api.post<CalagemMg>(
    '/agro-calculations/liming-aluminum-calcium-magnesium',
    dados,
  )
}

export async function salvarCalagemMg(
  fieldId: number,
  dados: EntradaCalagemMg,
  camadaLaudoId?: number | null,
): Promise<CalculoAgronomico> {
  return api.post<CalculoAgronomico>(
    comOrigemDoLaudo(
      `/fields/${fieldId}/agro-calculations/liming-aluminum-calcium-magnesium`,
      camadaLaudoId,
    ),
    dados,
  )
}

/** Quadro 8.1 da 5ª Aproximação: mt, X e Ve por cultura, na ordem do manual. */
export async function listarCulturasCalagem(): Promise<CulturaCalagem[]> {
  const dados = await api.get<CulturaCalagem[]>('/agro-calculations/liming-crops')
  return dados ?? []
}

/** Gesso pelo Boletim 100 (IAC), a alternativa paulista à CT 32. */
export async function calcularGessagemBoletim100(
  dados: EntradaGessagemBoletim100,
): Promise<RecomendacaoGessagem> {
  return api.post<RecomendacaoGessagem>('/agro-calculations/gypsum-boletim-100', dados)
}

export async function salvarGessagemBoletim100(
  fieldId: number,
  dados: EntradaGessagemBoletim100,
  camadaLaudoId?: number | null,
): Promise<CalculoAgronomico> {
  return api.post<CalculoAgronomico>(
    comOrigemDoLaudo(
      `/fields/${fieldId}/agro-calculations/gypsum-boletim-100`,
      camadaLaudoId,
    ),
    dados,
  )
}

/** Culturas com limite próprio de alumínio para o gesso no Boletim 100. */
export async function listarCulturasGessoBoletim100(): Promise<CulturaGessoBoletim100[]> {
  const dados = await api.get<CulturaGessoBoletim100[]>(
    '/agro-calculations/gypsum-boletim-100-crops',
  )
  return dados ?? []
}

/** Alvo da calagem e cultura do gesso pela cultura do talhão (regra do backend, CALC-09). */
export async function obterPadroesDaCultura(
  uf: string | null,
  cultura: string | null,
): Promise<PadroesDaCultura> {
  const params = new URLSearchParams()
  if (uf) params.set('uf', uf)
  if (cultura) params.set('crop', cultura)
  return api.get<PadroesDaCultura>(`/agro-calculations/crop-defaults?${params}`)
}

/** Região de manual da UF e o método de calagem que ela indica (regra do backend). */
export async function obterRegiaoManual(uf: string): Promise<RegiaoManual> {
  return api.get<RegiaoManual>(`/agro-calculations/regions/${encodeURIComponent(uf)}`)
}

// ── Alertas ────────────────────────────────────────────────────────────────

export const TAMANHO_PAGINA_ALERTAS = 20

/** Uma página dos alertas do usuário: não lidos primeiro, depois os mais recentes. */
export function listarAlertas(pagina: number, incluirResolvidos: boolean) {
  return getPagina<Alerta>(
    `/alerts?page=${pagina}&size=${TAMANHO_PAGINA_ALERTAS}&includeResolved=${incluirResolvidos}`,
  )
}

export async function contarAlertasNaoLidos(): Promise<number> {
  const resposta = await api.get<{ count: number }>('/alerts/unread-count')
  return resposta?.count ?? 0
}

export function marcarAlertaComoLido(id: number) {
  return api.put<Alerta>(`/alerts/${id}/read`)
}

export function marcarTodosAlertasComoLidos() {
  return api.put<{ updated: number }>('/alerts/read-all')
}

// ── Estoque de insumos ─────────────────────────────────────────────────────

interface InsumoApi {
  id: number
  farmId: number
  name: string
  category: GrupoInsumo
  unit: UnidadeInsumo
  balance: number
  averageCost: number
  stockValue: number
  minimumBalance: number | null
  status: SituacaoEstoque
}

const paraInsumo = (i: InsumoApi): Insumo => ({
  id: i.id,
  farmId: i.farmId,
  nome: i.name,
  grupo: i.category,
  unidade: i.unit,
  saldo: i.balance,
  custoMedio: i.averageCost,
  valorEmEstoque: i.stockValue,
  minimo: i.minimumBalance ?? null,
  situacao: i.status,
})

interface LancamentoApi {
  id: number
  itemId: number
  type: TipoLancamento
  quantity: number
  unitCost: number
  totalCost: number
  occurredOn: string
  operationId?: number | null
  reversesMovementId?: number | null
  note?: string | null
  operation?: {
    id: number
    type: TipoOperacao
    date: string
    fieldId: number
    fieldName: string
  } | null
}

const paraLancamento = (l: LancamentoApi): Lancamento => ({
  id: l.id,
  insumoId: l.itemId,
  tipo: l.type,
  quantidade: l.quantity,
  custoUnitario: l.unitCost,
  custoTotal: l.totalCost,
  data: l.occurredOn,
  operacaoId: l.operationId ?? null,
  operacao: l.operation
    ? {
        id: l.operation.id,
        tipo: l.operation.type,
        data: l.operation.date,
        talhaoId: l.operation.fieldId,
        talhaoNome: l.operation.fieldName,
      }
    : null,
  estornaId: l.reversesMovementId ?? null,
  observacao: l.note ?? null,
})

interface InsumoDaOperacaoApi {
  itemId: number
  itemName: string
  unit: UnidadeInsumo | null
  quantity: number
  balance: number | null
  shortage: number
  unitCost: number
  cost: number
  consumed: boolean
}

const paraInsumoDaOperacao = (i: InsumoDaOperacaoApi): InsumoDaOperacao => ({
  insumoId: i.itemId,
  nome: i.itemName,
  unidade: i.unit,
  quantidade: i.quantity,
  saldo: i.balance,
  falta: i.shortage,
  custoUnitario: i.unitCost,
  custo: i.cost,
  baixado: i.consumed,
})

/** 20 por página, como as demais listas que crescem. */
export const INSUMOS_POR_PAGINA = 20

export interface FiltroDeInsumos {
  readonly fazendaId?: number
  readonly busca?: string
  readonly abaixoDoMinimo?: boolean
  readonly pagina?: number
}

/** Estoque do usuário, uma página por vez, por ordem de nome. */
export async function listarInsumos(
  filtro: FiltroDeInsumos = {},
): Promise<Pagina<Insumo>> {
  const params = new URLSearchParams({
    page: String(filtro.pagina ?? 0),
    size: String(INSUMOS_POR_PAGINA),
  })
  if (filtro.fazendaId !== undefined) params.set('farmId', String(filtro.fazendaId))
  if (filtro.busca?.trim()) params.set('query', filtro.busca.trim())
  if (filtro.abaixoDoMinimo) params.set('belowMinimum', 'true')
  const pagina = await getPagina<InsumoApi>(`/inventory-items?${params.toString()}`)
  return { ...pagina, itens: pagina.itens.map(paraInsumo) }
}

export async function buscarInsumo(id: number): Promise<Insumo> {
  return paraInsumo(await api.get<InsumoApi>(`/inventory-items/${id}`))
}

export interface InsumoPayload {
  farmId: number
  name: string
  category: GrupoInsumo
  unit: UnidadeInsumo
  minimumBalance?: number
  /** Saldo inicial: entra no extrato como uma compra. Vem junto do preço. */
  initialQuantity?: number
  initialUnitCost?: number
}

export async function criarInsumo(dados: InsumoPayload): Promise<Insumo> {
  return paraInsumo(await api.post<InsumoApi>('/inventory-items', dados))
}

/** A unidade e o saldo não mudam por aqui: a unidade é fixa e o saldo muda por lançamento. */
export async function atualizarInsumo(
  id: number,
  dados: { name: string; category: GrupoInsumo; minimumBalance?: number },
): Promise<Insumo> {
  return paraInsumo(await api.put<InsumoApi>(`/inventory-items/${id}`, dados))
}

export async function excluirInsumo(id: number): Promise<void> {
  await api.del(`/inventory-items/${id}`)
}

export async function registrarEntrada(
  id: number,
  dados: { quantity: number; unitCost: number; date: string; note?: string },
): Promise<Lancamento> {
  return paraLancamento(
    await api.post<LancamentoApi>(`/inventory-items/${id}/entries`, dados),
  )
}

export async function ajustarEstoque(
  id: number,
  dados: { countedBalance: number; reason: string },
): Promise<Lancamento> {
  return paraLancamento(
    await api.post<LancamentoApi>(`/inventory-items/${id}/adjustments`, dados),
  )
}

/** Extrato do insumo, do mais recente ao mais antigo, 20 por página. */
export async function listarLancamentos(
  insumoId: number,
  pagina = 0,
): Promise<Pagina<Lancamento>> {
  const resposta = await getPagina<LancamentoApi>(
    `/inventory-items/${insumoId}/movements?page=${pagina}&size=${INSUMOS_POR_PAGINA}`,
  )
  return { ...resposta, itens: resposta.itens.map(paraLancamento) }
}

/** Insumos da operação, com saldo, falta e custo: o que vai baixar ao finalizar. */
export async function listarInsumosDaOperacao(
  operacaoId: number,
): Promise<InsumoDaOperacao[]> {
  const dados = await api.get<InsumoDaOperacaoApi[]>(`/operations/${operacaoId}/inputs`)
  return (dados ?? []).map(paraInsumoDaOperacao)
}

/** Troca a lista inteira de insumos da operação pendente; o que não vier sai. */
export async function substituirInsumosDaOperacao(
  operacaoId: number,
  linhas: readonly { insumoId: number; quantidade: number }[],
): Promise<InsumoDaOperacao[]> {
  const dados = await api.put<InsumoDaOperacaoApi[]>(`/operations/${operacaoId}/inputs`, {
    inputs: linhas.map((l) => ({ itemId: l.insumoId, quantity: l.quantidade })),
  })
  return (dados ?? []).map(paraInsumoDaOperacao)
}
