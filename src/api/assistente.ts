import { postStream } from './client'

export type EstadoFerramenta = 'executando' | 'concluida' | 'erro'

export type EventoAssistente =
  | { tipo: 'delta'; texto: string }
  | { tipo: 'ferramenta'; nome: string; estado: EstadoFerramenta }

export interface EntradaAssistente {
  mensagem: string
  arquivoBase64: string | null
  mimeType: string | null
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

  if (typeof obj.event === 'string' && typeof obj.tool === 'string') {
    const estado = MAPA_EVENTO_FERRAMENTA[obj.event]
    if (estado) return { tipo: 'ferramenta', nome: obj.tool, estado }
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
