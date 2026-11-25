import { API_BASE_URL, isPublicEndpoint } from './config'
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './tokens'

/**
 * Cliente HTTP do SafraLogic.
 *
 * Porta a lógica de api-client.js do sistema anterior, que tinha duas coisas
 * boas demais para reescrever do zero:
 *   1. interceptor de 401 com FILA de refresh — várias requisições tomando 401
 *      ao mesmo tempo disparam um único refresh; as demais esperam o resultado.
 *      Sem isso, N requisições simultâneas fazem N refreshes e o Keycloak
 *      invalida o refresh token no meio do caminho.
 *   2. normalização do envelope de erro do Spring (AdvancedErrorResponse).
 */

export class ApiError extends Error {
  status: number
  details: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

/** Disparado quando a sessão morre de vez (refresh falhou). */
type SessionExpiredHandler = () => void
let onSessionExpired: SessionExpiredHandler | null = null

export function setSessionExpiredHandler(handler: SessionExpiredHandler | null) {
  onSessionExpired = handler
}

// ── Fila de refresh ────────────────────────────────────────────────────────
let isRefreshing = false
let refreshWaiters: ((ok: boolean) => void)[] = []

function notifyWaiters(ok: boolean) {
  refreshWaiters.forEach((resolve) => resolve(ok))
  refreshWaiters = []
}

async function attemptTokenRefresh(): Promise<boolean> {
  if (isRefreshing) {
    return new Promise<boolean>((resolve) => refreshWaiters.push(resolve))
  }

  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    notifyWaiters(false)
    return false
  }

  isRefreshing = true
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })

    if (!res.ok) {
      notifyWaiters(false)
      return false
    }

    const data = (await res.json()) as {
      accessToken: string
      refreshToken?: string
    }
    setTokens(data.accessToken, data.refreshToken)
    notifyWaiters(true)
    return true
  } catch {
    notifyWaiters(false)
    return false
  } finally {
    isRefreshing = false
  }
}

// ── Erros ──────────────────────────────────────────────────────────────────

interface SpringErrorBody {
  messages?: string[]
  error?: string
  message?: string
}

/**
 * O backend responde AdvancedErrorResponse:
 * { status, error, messages: [...], path, timestamp }
 * Prioridade: messages → error → message → genérico.
 */
async function buildError(response: Response): Promise<ApiError> {
  const text = await response.text()
  let body: SpringErrorBody = {}
  try {
    body = text ? (JSON.parse(text) as SpringErrorBody) : {}
  } catch {
    body = { message: text || `Erro ${response.status}` }
  }

  const message = body.messages?.length
    ? body.messages.join(' ')
    : (body.error ?? body.message ?? `Erro ${response.status}`)

  return new ApiError(message, response.status, body)
}

// ── Requisição ─────────────────────────────────────────────────────────────

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * Page<T> como o backend serializa: @EnableSpringDataWebSupport(VIA_DTO) põe os
 * totais dentro de "page", não na raiz.
 */
interface SpringPage<T> {
  content: T[]
  page?: {
    size: number
    number: number
    totalElements: number
    totalPages: number
  }
}

function isSpringPage(value: unknown): value is SpringPage<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'content' in value &&
    Array.isArray((value as { content: unknown }).content)
  )
}

function criarHeaders(
  endpoint: string,
  ehFormData: boolean,
  extras?: Record<string, string>,
): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json', ...extras }
  // FormData (upload de arquivo): o browser define o Content-Type com o
  // boundary sozinho — setar na mão quebra o multipart.
  if (!ehFormData) headers['Content-Type'] = 'application/json'

  if (!isPublicEndpoint(endpoint)) {
    const token = getAccessToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  return headers
}

async function request<T>(
  method: Method,
  endpoint: string,
  data?: unknown,
  isRetry = false,
  manterPagina = false,
  cabecalhos?: Record<string, string>,
): Promise<T> {
  const ehFormData = data instanceof FormData
  const headers = criarHeaders(endpoint, ehFormData, cabecalhos)

  const init: RequestInit = { method, headers }
  if (data !== undefined && method !== 'GET' && method !== 'DELETE') {
    init.body = ehFormData ? data : JSON.stringify(data)
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, init)

  // Interceptor de 401: tenta renovar uma vez e repete a chamada original.
  if (response.status === 401 && !isRetry && !isPublicEndpoint(endpoint)) {
    const refreshed = await attemptTokenRefresh()
    if (refreshed) return request<T>(method, endpoint, data, true, manterPagina, cabecalhos)

    clearTokens()
    onSessionExpired?.()
    throw new ApiError('Sessão expirada. Faça login novamente.', 401)
  }

  if (!response.ok) throw await buildError(response)

  /*
   * ResponseEntity<Void> do Spring (ex.: forgot-password, reset-password) manda
   * 200 sem corpo nenhum — não é exclusividade do 204. response.json() numa
   * resposta vazia lança SyntaxError, então lê como texto primeiro.
   */
  if (response.status === 204) return null as T
  const texto = await response.text()
  if (!texto) return null as T
  const raw: unknown = JSON.parse(texto)

  // Listagens do Spring vêm como Page<T>; a UI só quer o array, salvo quando pagina.
  return (isSpringPage(raw) && !manterPagina ? raw.content : raw) as T
}

/** Uma página de uma listagem do Spring, para a tela paginar sem perder o total. */
export interface Pagina<T> {
  readonly itens: T[]
  /** Índice da página, a partir de 0 (o do Spring). */
  readonly pagina: number
  readonly totalPaginas: number
  readonly totalItens: number
}

/** GET de listagem paginada: mantém o total, que o api.get descarta. */
export async function getPagina<T>(endpoint: string): Promise<Pagina<T>> {
  const page = await request<SpringPage<T>>('GET', endpoint, undefined, false, true)
  return {
    itens: page?.content ?? [],
    pagina: page?.page?.number ?? 0,
    totalPaginas: page?.page?.totalPages ?? 0,
    totalItens: page?.page?.totalElements ?? 0,
  }
}

/** Baixa um recurso como Blob (PDF de laudo, foto de visita). */
export async function getBlob(endpoint: string): Promise<Blob> {
  const headers: Record<string, string> = { Accept: '*/*' }
  const token = getAccessToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE_URL}${endpoint}`, { headers })
  if (!response.ok) throw await buildError(response)
  return response.blob()
}

/**
 * Abre um stream SSE autenticado por POST (mensagem do assistente, retomar a
 * tarefa em espera) e devolve o corpo do stream. O DELETE que também responde
 * em SSE usa o irmão `deleteStream`; os dois passam por `abrirStream`.
 *
 * Não dá pra usar EventSource: ele só faz GET e não aceita header
 * Authorization. Por isso é fetch com stream, e por isso mora aqui e não num
 * arquivo à parte — precisa do attemptTokenRefresh() que é privado deste
 * módulo, pra herdar a mesma fila de refresh de 401 do resto do cliente.
 */
export function postStream(
  endpoint: string,
  data?: unknown,
  signal?: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  return abrirStream('POST', endpoint, data, signal)
}

/** Mesmo stream autenticado, para o DELETE que também responde em SSE. */
export function deleteStream(endpoint: string, signal?: AbortSignal): Promise<ReadableStream<Uint8Array>> {
  return abrirStream('DELETE', endpoint, undefined, signal)
}

async function abrirStream(
  method: 'POST' | 'DELETE',
  endpoint: string,
  data: unknown,
  signal?: AbortSignal,
  isRetry = false,
): Promise<ReadableStream<Uint8Array>> {
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
  }
  if (data !== undefined) headers['Content-Type'] = 'application/json'
  if (!isPublicEndpoint(endpoint)) {
    const token = getAccessToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: data === undefined ? undefined : JSON.stringify(data),
    signal,
  })

  /*
   * O 401 chega no cabeçalho, antes de qualquer byte do corpo: nenhum delta
   * foi emitido, o backend nem chegou a gravar nada na memória da conversa.
   * O corpo é um objeto simples (não um stream já consumido), então repetir
   * a chamada é seguro — e cai na mesma fila de refresh do resto do cliente:
   * se um GET e o stream tomarem 401 juntos, continua sendo um refresh só.
   */
  if (response.status === 401 && !isRetry && !isPublicEndpoint(endpoint)) {
    const refreshed = await attemptTokenRefresh()
    if (refreshed) return abrirStream(method, endpoint, data, signal, true)

    clearTokens()
    onSessionExpired?.()
    throw new ApiError('Sessão expirada. Faça login novamente.', 401)
  }

  if (!response.ok) throw await buildError(response)
  if (!response.body) throw new ApiError('Streaming indisponível neste navegador.', 0)

  return response.body
}

export const api = {
  get: <T>(endpoint: string) => request<T>('GET', endpoint),
  /** `cabecalhos` extras, como o Idempotency-Key de um envio que não pode sair duas vezes. */
  post: <T>(endpoint: string, data?: unknown, cabecalhos?: Record<string, string>) =>
    request<T>('POST', endpoint, data, false, false, cabecalhos),
  put: <T>(endpoint: string, data?: unknown) => request<T>('PUT', endpoint, data),
  patch: <T>(endpoint: string, data?: unknown) => request<T>('PATCH', endpoint, data),
  del: <T>(endpoint: string) => request<T>('DELETE', endpoint),
  /** Upload multipart — mesma fila de refresh de 401 do resto do cliente. */
  postFile: <T>(endpoint: string, campo: string, arquivo: File) => {
    const formData = new FormData()
    formData.append(campo, arquivo)
    return request<T>('POST', endpoint, formData)
  },
}
