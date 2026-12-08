import { api, ApiError, deleteStream, postStream } from './client'

export type EstadoFerramenta = 'executando' | 'concluida' | 'erro'

/** Tipos da lista fechada do backend (ActionType): não existe apagar. */
export type TipoAcao = 'criar' | 'editar' | 'agendar' | 'reagendar'

/**
 * Proposta de gravação que o assistente montou com dados lidos do sistema.
 * Nada foi gravado: só o Confirmar da pessoa executa.
 */
export interface AcaoPendente {
  id: string
  tipo: TipoAcao
  resumo: string[]
  link: string | null
  /** Instante ISO em que o backend descarta a proposta (10 minutos). */
  venceEm: string
  /**
   * O que a pessoa precisa digitar no próprio cartão antes do Confirmar.
   * O CPF/CNPJ vai direto ao servidor, sem passar pelo modelo (LGPD).
   */
  entradaExigida: 'documento' | null
}

export interface Escolha {
  rotulo: string
  /** O pedido inteiro que o toque envia ao assistente, não só o rótulo. */
  valor: string
  /** O dado que diferencia opções de mesmo nome (ex.: "Lido em 25/11/2026, 10h09"). */
  detalhe: string | null
}

export type EventoAssistente =
  | { tipo: 'delta'; texto: string }
  | {
      tipo: 'ferramenta'
      nome: string
      estado: EstadoFerramenta
      /** O nome em português, o texto de carregamento e a chave do ícone vêm do servidor (opcionais). */
      rotulo?: string
      carregando?: string
      icone?: string
    }
  | { tipo: 'acao_pendente'; acao: AcaoPendente }
  | { tipo: 'escolhas'; itens: Escolha[] }
  | { tipo: 'tarefa_em_espera'; tarefa: TarefaEmEspera }

export interface ItemInformado {
  rotulo: string
  valor: string
}

/**
 * Coleta que ficou parada quando a pessoa mudou de assunto. Pode trazer CPF ou
 * CNPJ digitado: vive só na memória da tela, nunca no localStorage (LGPD).
 */
export interface TarefaEmEspera {
  titulo: string
  informado: ItemInformado[]
  faltam: string[]
}

export interface EntradaAssistente {
  mensagem: string
  arquivoBase64: string | null
  mimeType: string | null
}

const CAMINHO_INTERNO = /^\/(?![/\\])[A-Za-z0-9/_\-?=&#.%]*$/
const SAIDA_INTERNA = /^\/(?![/\\])/
const SEGMENTO_DE_PONTOS = /^(?:\.|%2e){1,2}$/i

/**
 * Só caminho interno do portal. A lista de caracteres barra a barra invertida
 * ("/\\evil.com" o navegador lê como "//evil.com") e os de controle. No caminho,
 * "//" e os segmentos "." e ".." (também codificados) são recusados: a URL normaliza
 * "/a/..//evil.com" para "//evil.com", que o Link do react-router trata como externo.
 * A conferência pela URL resolvida garante a mesma origem, e a saída (caminho, busca
 * e âncora) tem de continuar começando com uma única barra.
 */
export function linkInterno(link: unknown): string | null {
  if (typeof link !== 'string' || !CAMINHO_INTERNO.test(link)) return null
  const caminho = link.split(/[?#]/, 1)[0] ?? ''
  if (caminho.includes('//')) return null
  if (caminho.split('/').some((segmento) => SEGMENTO_DE_PONTOS.test(segmento))) return null
  try {
    const origem = globalThis.location.origin
    const url = new URL(link, origem)
    if (url.origin !== origem) return null
    const saida = url.pathname + url.search + url.hash
    return SAIDA_INTERNA.test(saida) ? saida : null
  } catch {
    return null
  }
}

const MAPA_TIPO_ACAO: Record<string, TipoAcao> = {
  CREATE: 'criar',
  UPDATE: 'editar',
  SCHEDULE: 'agendar',
  RESCHEDULE: 'reagendar',
}

/**
 * Valida campo a campo: um evento de ação malformado some em vez de virar um
 * cartão com Confirmar apontando para id vazio. Tipo fora da lista fechada
 * também some — o cliente nunca mostra Confirmar para algo que não conhece.
 */
function interpretarAcaoPendente(obj: Record<string, unknown>): AcaoPendente | null {
  const { id, type, summary, link, expiresAt, requiredInput } = obj
  const tipo = typeof type === 'string' ? MAPA_TIPO_ACAO[type] : undefined
  if (typeof id !== 'string' || !id || !tipo) return null
  if (!Array.isArray(summary) || !summary.every((l) => typeof l === 'string')) return null
  if (typeof expiresAt !== 'string' || Number.isNaN(Date.parse(expiresAt))) return null
  return {
    id,
    tipo,
    resumo: summary as string[],
    link: linkInterno(link),
    venceEm: expiresAt,
    entradaExigida: requiredInput === 'DOCUMENT' ? 'documento' : null,
  }
}

function interpretarEscolhas(obj: Record<string, unknown>): Escolha[] | null {
  if (!Array.isArray(obj.items)) return null
  const itens = obj.items.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return []
    const { label, value, detail } = item as Record<string, unknown>
    return typeof label === 'string' && typeof value === 'string' && label && value
      ? [{ rotulo: label, valor: value, detalhe: typeof detail === 'string' && detail ? detail : null }]
      : []
  })
  return itens.length > 0 ? itens : null
}

/**
 * Título vazio ou nada faltando: não há o que retomar, então o evento some em
 * vez de virar um cartão sem ação possível. Item informado malformado derruba
 * o evento inteiro (o resumo parcial enganaria a pessoa sobre o que foi pego).
 */
export function interpretarTarefaEmEspera(obj: Record<string, unknown>): TarefaEmEspera | null {
  const { title, collected, missing } = obj
  if (typeof title !== 'string' || !title.trim()) return null
  if (!Array.isArray(missing) || missing.length === 0) return null
  if (!missing.every((m) => typeof m === 'string' && m)) return null
  if (!Array.isArray(collected)) return null
  const informado: ItemInformado[] = []
  for (const item of collected) {
    if (typeof item !== 'object' || item === null) return null
    const { label, value } = item as Record<string, unknown>
    if (typeof label !== 'string' || typeof value !== 'string' || !label) return null
    informado.push({ rotulo: label, valor: value })
  }
  return { titulo: title, informado, faltam: missing as string[] }
}

/** Campo de texto opcional do evento: vazio ou de outro tipo conta como ausente. */
function textoOpcional<C extends string>(chave: C, valor: unknown): Partial<Record<C, string>> {
  return typeof valor === 'string' && valor.trim() ? ({ [chave]: valor } as Record<C, string>) : {}
}

const MAPA_EVENTO_FERRAMENTA: Record<string, EstadoFerramenta> = {
  tool_start: 'executando',
  tool_done: 'concluida',
  tool_error: 'erro',
}

/**
 * Interpreta uma linha SSE. `null` cobre três casos de propósito: linha sem
 * `data:`, JSON malformado (nunca vira texto cru — o SW do legado fazia isso
 * e injetava lixo na resposta) e os eventos `thinking`/`done` do backend, que
 * o cliente ignora — o fim da resposta é o fechamento do stream, não um
 * evento específico (o backend nunca manda `[DONE]`).
 */
function interpretarLinha(linha: string): EventoAssistente | null {
  if (!linha.startsWith('data:')) return null
  const payload = linha.slice(5)
  if (!payload.trim()) return null

  let json: unknown
  try {
    json = JSON.parse(payload)
  } catch {
    return null
  }

  if (typeof json !== 'object' || json === null) return null
  const obj = json as Record<string, unknown>

  if (typeof obj.delta === 'string') {
    return { tipo: 'delta', texto: obj.delta }
  }

  if (obj.event === 'pending_action') {
    const acao = interpretarAcaoPendente(obj)
    return acao ? { tipo: 'acao_pendente', acao } : null
  }

  if (obj.event === 'choices') {
    const itens = interpretarEscolhas(obj)
    return itens ? { tipo: 'escolhas', itens } : null
  }

  if (obj.event === 'suspended_task') {
    const tarefa = interpretarTarefaEmEspera(obj)
    return tarefa ? { tipo: 'tarefa_em_espera', tarefa } : null
  }

  if (typeof obj.event === 'string' && typeof obj.tool === 'string') {
    const estado = MAPA_EVENTO_FERRAMENTA[obj.event]
    if (estado) {
      return {
        tipo: 'ferramenta',
        nome: obj.tool,
        estado,
        ...textoOpcional('rotulo', obj.label),
        ...textoOpcional('carregando', obj.loading),
        ...textoOpcional('icone', obj.icon),
      }
    }
  }

  return null
}

/**
 * Consome o stream de POST /ai/stream como um gerador assíncrono — a UI faz
 * `for await`, o que deixa o consumo linear e o cancelamento natural (basta
 * abortar o `signal` e sair do laço).
 */
export async function* enviarMensagemAssistente(
  entrada: EntradaAssistente,
  signal: AbortSignal,
): AsyncGenerator<EventoAssistente> {
  /*
   * Traduz para o contrato do backend, que é ChatRequest(message, fileBase64,
   * mimeType) -- mandar EntradaAssistente cru fazia `message` chegar null e o
   * endpoint estourar "text cannot be null or empty". A tradução mora aqui, e
   * não na UI, pelo mesmo motivo dos mapeadores de recursos.ts: o vocabulário
   * em português fica do lado de cá e o contrato HTTP não vaza para dentro do
   * app.
   */
  const corpo = await postStream(
    '/ai/stream',
    {
      message: entrada.mensagem,
      fileBase64: entrada.arquivoBase64,
      mimeType: entrada.mimeType,
    },
    signal,
  )
  yield* lerStream(corpo)
}

/** POST /ai/suspended-task/resume: sem corpo; devolve o mesmo stream do chat. */
export async function* retomarTarefa(signal: AbortSignal): AsyncGenerator<EventoAssistente> {
  yield* lerStream(await postStream('/ai/suspended-task/resume', undefined, signal))
}

/** DELETE /ai/suspended-task: o servidor responde "Tarefa descartada." em stream. */
export async function* descartarTarefa(signal: AbortSignal): AsyncGenerator<EventoAssistente> {
  yield* lerStream(await deleteStream('/ai/suspended-task', signal))
}

async function* lerStream(corpo: ReadableStream<Uint8Array>): AsyncGenerator<EventoAssistente> {
  const leitor = corpo.getReader()
  const decodificador = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await leitor.read()
      if (done) break

      // { stream: true } acumula estado entre chamadas — sem isso um
      // caractere acentuado partido entre dois chunks vira lixo (�).
      buffer += decodificador.decode(value, { stream: true })

      const linhas = buffer.split(/\r?\n/)
      buffer = linhas.pop() ?? ''
      for (const linha of linhas) {
        const evento = interpretarLinha(linha)
        if (evento) yield evento
      }
    }

    // Flush do decoder (sequência UTF-8 partida bem no fim) + o que sobrou no
    // buffer sem \n final — o fechamento do stream é o próprio fim, não há
    // marcador de término mandado pelo backend.
    buffer += decodificador.decode()
    for (const linha of buffer.split(/\r?\n/)) {
      const evento = interpretarLinha(linha)
      if (evento) yield evento
    }
  } finally {
    await leitor.cancel().catch(() => {})
  }
}

export type DecisaoAcao = 'confirmar' | 'cancelar' | 'desfazer'

export type SituacaoResposta = 'salva' | 'cancelada' | 'desfeita' | 'falhou' | 'vencida'

export interface RespostaAcao {
  situacao: SituacaoResposta
  mensagem: string
  link: string | null
  /** Id da ação inversa: só vem em edição e remarcação salvas. */
  idDesfazer: string | null
}

interface ActionOutcomeResponse {
  status: 'SAVED' | 'CANCELLED' | 'UNDONE' | 'FAILED'
  message: string
  link?: string | null
  undoActionId?: string | null
}

const CAMINHO_DECISAO: Record<DecisaoAcao, string> = {
  confirmar: 'confirm',
  cancelar: 'cancel',
  desfazer: 'undo',
}

const MAPA_SITUACAO: Record<ActionOutcomeResponse['status'], SituacaoResposta> = {
  SAVED: 'salva',
  CANCELLED: 'cancelada',
  UNDONE: 'desfeita',
  FAILED: 'falhou',
}

/**
 * Manda só o id: tipo e dados ficaram no servidor quando a proposta nasceu,
 * então o cliente não consegue trocar o que vai ser gravado. O 404 junta
 * vencida, já usada e de outra pessoa — o backend responde igual de
 * propósito, e a tela diz o mesmo nos três casos.
 */
export async function decidirAcao(
  id: string,
  decisao: DecisaoAcao,
  documento?: string,
): Promise<RespostaAcao> {
  try {
    // O documento só vai no Confirmar da proposta que pediu; nunca entra no texto do chat.
    const corpo = decisao === 'confirmar' && documento ? { document: documento } : undefined
    const resposta = await api.post<ActionOutcomeResponse>(
      `/ai/actions/${encodeURIComponent(id)}/${CAMINHO_DECISAO[decisao]}`,
      corpo,
    )
    return {
      situacao: MAPA_SITUACAO[resposta.status] ?? 'falhou',
      mensagem: resposta.message,
      link: linkInterno(resposta.link),
      idDesfazer: resposta.undoActionId ?? null,
    }
  } catch (erro) {
    if (erro instanceof ApiError && erro.status === 404) {
      return {
        situacao: 'vencida',
        mensagem: 'Este pedido venceu ou já foi usado. Peça de novo ao assistente.',
        link: null,
        idDesfazer: null,
      }
    }
    throw erro
  }
}
