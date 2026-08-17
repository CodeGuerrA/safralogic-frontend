import { api, getBlob } from './client'
import type { AnaliseSolo, Ciclo, Fazenda, Operacao, Produtor, Talhao } from './tipos'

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
}

const paraFazenda = (f: FazendaApi): Fazenda => ({
  id: f.id,
  producerId: f.producerId,
  name: f.name,
  city: f.city ?? null,
  state: f.state ?? null,
  fieldCount: f.fieldCount ?? 0,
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
}

/** `identification` no backend é o `name` na UI; `farmId` aparece como `propertyId`. */
const paraTalhao = (t: TalhaoApi): Talhao => ({
  id: t.id,
  farmId: t.farmId ?? t.propertyId ?? 0,
  name: t.identification ?? t.name ?? '',
  area: t.area,
  crop: t.currentCrop ?? t.crop ?? null,
  soilType: t.soilType ?? 'Não informado',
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

export async function excluirTalhao(id: number): Promise<void> {
  await api.del(`/fields/${id}`)
}

// ── Ciclos ─────────────────────────────────────────────────────────────────
// Sem endpoint de listagem geral (cada ciclo pertence a um talhão) — por
// isso não entra no padrão de join no cliente dos outros recursos.

export async function listarCiclosDoTalhao(fieldId: number): Promise<Ciclo[]> {
  const dados = await api.get<Ciclo[]>(`/fields/${fieldId}/cycles`)
  return dados ?? []
}

/** Nome gerado pelo backend a partir da cultura e da data — sem corpo na requisição. */
export async function iniciarCiclo(fieldId: number): Promise<Ciclo> {
  return api.post<Ciclo>(`/fields/${fieldId}/cycles`)
}

/** Data de encerramento vira "hoje" automaticamente no backend. */
export async function encerrarCiclo(id: number): Promise<Ciclo> {
  return api.put<Ciclo>(`/cycles/${id}/finalize`)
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
})

export async function listarOperacoes(): Promise<Operacao[]> {
  const dados = await api.get<OperacaoApi[]>(`/operations?size=${TAMANHO_MAXIMO}`)
  return (dados ?? []).map(paraOperacao)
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

export async function finalizarOperacao(id: number): Promise<Operacao> {
  const finalizada = await api.put<OperacaoApi>(`/operations/${id}/finalize`)
  return paraOperacao(finalizada)
}

export async function excluirOperacao(id: number): Promise<void> {
  await api.del(`/operations/${id}`)
}

// ── Análises de solo ───────────────────────────────────────────────────────
// Sem endpoint de listagem geral (cada análise pertence a um talhão), sem
// edição — só enviar PDF, listar, baixar e excluir.

export async function listarAnalisesSolo(fieldId: number): Promise<AnaliseSolo[]> {
  const dados = await api.get<AnaliseSolo[]>(`/fields/${fieldId}/soil-analyses`)
  return dados ?? []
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
