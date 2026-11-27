import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EntradaAssistente } from './assistente'
import {
  descartarTarefa,
  enviarMensagemAssistente,
  retomarTarefa,
  type EventoAssistente,
} from './assistente'
import { setTokens } from './tokens'

/** Simula a resposta SSE emitindo cada string de `pedacos` como um chunk separado. */
function respostaSse(pedacos: string[]) {
  const codificador = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    start(controlador) {
      pedacos.forEach((p) => controlador.enqueue(codificador.encode(p)))
      controlador.close()
    },
  })
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  })
}

/** Simula uma resposta SSE com os bytes já prontos — pra partir um caractere multi-byte no meio. */
function respostaSseBytes(pedacos: Uint8Array[]) {
  const stream = new ReadableStream<Uint8Array>({
    start(controlador) {
      pedacos.forEach((p) => controlador.enqueue(p))
      controlador.close()
    },
  })
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  })
}

async function coletar(
  // Anotado com o tipo de domínio: sem isso o TS infere `null` literal a partir
  // do default e o teste não consegue passar um arquivo.
  entrada: EntradaAssistente = { mensagem: 'oi', arquivoBase64: null, mimeType: null },
): Promise<EventoAssistente[]> {
  const eventos: EventoAssistente[] = []
  for await (const evento of enviarMensagemAssistente(entrada, new AbortController().signal)) {
    eventos.push(evento)
  }
  return eventos
}

describe('enviarMensagemAssistente (contrato de envio)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  /*
   * O backend lê ChatRequest(message, fileBase64, mimeType). Mandar os nomes
   * internos em pt-BR fazia `message` chegar null e o /ai/stream estourar
   * "text cannot be null or empty" -- sem mensagem útil na tela, porque o
   * handler global não consegue serializar o erro num endpoint SSE. Nenhum
   * teste olhava o CORPO enviado, só o parser da resposta, então o
   * descasamento passou batido.
   */
  it('traduz os campos internos para o contrato do backend', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => respostaSse(['data:{"delta":"ok"}\n']))

    await coletar({ mensagem: 'oi', arquivoBase64: 'QUFB', mimeType: 'image/png' })

    const corpo = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))
    expect(corpo).toEqual({ message: 'oi', fileBase64: 'QUFB', mimeType: 'image/png' })
  })

  it('mantem os nulos de anexo em vez de omitir as chaves', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => respostaSse(['data:{"delta":"ok"}\n']))

    await coletar({ mensagem: 'so texto', arquivoBase64: null, mimeType: null })

    const corpo = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))
    expect(corpo).toEqual({ message: 'so texto', fileBase64: null, mimeType: null })
  })
})

describe('enviarMensagemAssistente (parser de SSE)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('junta uma linha partida entre dois chunks', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse(['data:{"del', 'ta":"oi"}\n']),
    )

    expect(await coletar()).toEqual([{ tipo: 'delta', texto: 'oi' }])
  })

  it('processa vários eventos no mesmo chunk', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse(['data:{"delta":"a"}\ndata:{"delta":"b"}\n']),
    )

    expect(await coletar()).toEqual([
      { tipo: 'delta', texto: 'a' },
      { tipo: 'delta', texto: 'b' },
    ])
  })

  it('aceita \\r\\n', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse(['data:{"delta":"x"}\r\n']),
    )

    expect(await coletar()).toEqual([{ tipo: 'delta', texto: 'x' }])
  })

  it('escolha com detalhe traz o detalhe; sem detalhe, fica nulo', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse([
        'data:{"event":"choices","items":[' +
          '{"label":"laudo.pdf","value":"Calcular a calagem do laudo laudo.pdf","detail":"Lido em 25/11/2026, 10h09"},' +
          '{"label":"Talhão 01","value":"Listar as visitas do Talhão 01"}]}\n',
      ]),
    )

    expect(await coletar()).toEqual([
      {
        tipo: 'escolhas',
        itens: [
          { rotulo: 'laudo.pdf', valor: 'Calcular a calagem do laudo laudo.pdf', detalhe: 'Lido em 25/11/2026, 10h09' },
          { rotulo: 'Talhão 01', valor: 'Listar as visitas do Talhão 01', detalhe: null },
        ],
      },
    ])
  })

  it('ignora JSON inválido em vez de tratar como texto cru', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse(['data:{quebrado\n', 'data:{"delta":"ok"}\n']),
    )

    expect(await coletar()).toEqual([{ tipo: 'delta', texto: 'ok' }])
  })

  it('ignora os eventos thinking e done', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse(['data:{"event":"thinking"}\n', 'data:{"event":"done"}\n']),
    )

    expect(await coletar()).toEqual([])
  })

  it('processa a cauda sem \\n final (fim do stream sem marcador)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse(['data:{"delta":"fim"}']),
    )

    expect(await coletar()).toEqual([{ tipo: 'delta', texto: 'fim' }])
  })

  it('remonta um caractere acentuado partido entre dois chunks', async () => {
    const bytesCompletos = new TextEncoder().encode('data:{"delta":"maçã"}\n')
    // Corta no meio dos bytes de "ç" (multi-byte em UTF-8).
    const indiceCorte = bytesCompletos.indexOf(0xa3)
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSseBytes([bytesCompletos.slice(0, indiceCorte), bytesCompletos.slice(indiceCorte)]),
    )

    expect(await coletar()).toEqual([{ tipo: 'delta', texto: 'maçã' }])
  })

  it('mapeia tool_start/tool_done/tool_error pro estado certo', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse([
        'data:{"event":"tool_start","tool":"listProducers"}\n',
        'data:{"event":"tool_done","tool":"listProducers"}\n',
        'data:{"event":"tool_error","tool":"listFields"}\n',
      ]),
    )

    expect(await coletar()).toEqual([
      { tipo: 'ferramenta', nome: 'listProducers', estado: 'executando' },
      { tipo: 'ferramenta', nome: 'listProducers', estado: 'concluida' },
      { tipo: 'ferramenta', nome: 'listFields', estado: 'erro' },
    ])
  })

  it('tool_start leva o nome em português, o texto de carregamento e a chave do ícone', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse([
        'data:{"event":"tool_start","tool":"updateFarm","label":"Edição de fazenda","loading":"Preparando a edição da fazenda…","icon":"pencil"}\n',
        'data:{"event":"tool_done","tool":"updateFarm","label":"","loading":7}\n',
      ]),
    )

    expect(await coletar()).toEqual([
      {
        tipo: 'ferramenta',
        nome: 'updateFarm',
        estado: 'executando',
        rotulo: 'Edição de fazenda',
        carregando: 'Preparando a edição da fazenda…',
        icone: 'pencil',
      },
      { tipo: 'ferramenta', nome: 'updateFarm', estado: 'concluida' },
    ])
  })

  it('intercala deltas e eventos de ferramenta na ordem do stream', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse([
        'data:{"delta":"Buscando..."}\n',
        'data:{"event":"tool_start","tool":"listFields"}\n',
        'data:{"event":"tool_done","tool":"listFields"}\n',
        'data:{"delta":" pronto."}\n',
      ]),
    )

    expect(await coletar()).toEqual([
      { tipo: 'delta', texto: 'Buscando...' },
      { tipo: 'ferramenta', nome: 'listFields', estado: 'executando' },
      { tipo: 'ferramenta', nome: 'listFields', estado: 'concluida' },
      { tipo: 'delta', texto: ' pronto.' },
    ])
  })

  it('para de emitir eventos e rejeita com AbortError quando o signal é abortado', async () => {
    const controlador = new AbortController()

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_entrada, init) => {
      const signal = init?.signal ?? undefined
      const stream = new ReadableStream<Uint8Array>({
        start(streamController) {
          const codificador = new TextEncoder()
          streamController.enqueue(codificador.encode('data:{"delta":"a"}\n'))
          // Trava aqui, como um fetch de verdade esperando o próximo chunk —
          // só resolve quando o signal abortar (mesma coisa que acontece com
          // o body de um fetch() nativo abortado no meio da leitura).
          const aoAbortar = () => streamController.error(new DOMException('Aborted', 'AbortError'))
          if (signal?.aborted) aoAbortar()
          else signal?.addEventListener('abort', aoAbortar)
        },
      })
      return new Response(stream, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })
    })

    const eventos: EventoAssistente[] = []
    const promessa = (async () => {
      for await (const evento of enviarMensagemAssistente(
        { mensagem: 'oi', arquivoBase64: null, mimeType: null },
        controlador.signal,
      )) {
        eventos.push(evento)
      }
    })()

    await new Promise((r) => setTimeout(r, 10))
    controlador.abort()

    await expect(promessa).rejects.toMatchObject({ name: 'AbortError' })
    expect(eventos).toEqual([{ tipo: 'delta', texto: 'a' }])
  })

  // O formato do corpo é assunto do bloco "contrato de envio" lá em cima;
  // aqui só o endereço e a credencial.
  it('manda Authorization e acerta a URL do endpoint', async () => {
    setTokens('token-123')
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => respostaSse(['data:{"delta":"ok"}\n']))

    await coletar({ mensagem: 'quantos produtores?', arquivoBase64: null, mimeType: null })

    const chamada = fetchSpy.mock.calls[0]
    expect(String(chamada?.[0])).toContain('/ai/stream')
    const init = chamada?.[1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token-123')
  })
})

const LINHA_TAREFA =
  'data:{"event":"suspended_task","title":"Cadastro de produtor","collected":[{"label":"Nome","value":"Ana"}],"missing":["CPF"]}\n'

describe('tarefa em espera (evento e chamadas)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('evento de tarefa em espera válido vira o tipo novo', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => respostaSse([LINHA_TAREFA]))
    expect(await coletar()).toEqual([
      {
        tipo: 'tarefa_em_espera',
        tarefa: {
          titulo: 'Cadastro de produtor',
          informado: [{ rotulo: 'Nome', valor: 'Ana' }],
          faltam: ['CPF'],
        },
      },
    ])
  })

  it('ignora o aviso com lista de faltas vazia ou título vazio', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse([
        'data:{"event":"suspended_task","title":"X","collected":[],"missing":[]}\n',
        'data:{"event":"suspended_task","title":"","collected":[],"missing":["CPF"]}\n',
      ]),
    )
    expect(await coletar()).toEqual([])
  })

  it('ignora o aviso com collected ou missing de tipo errado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      respostaSse([
        'data:{"event":"suspended_task","title":"X","collected":[{"label":"Nome"}],"missing":["CPF"]}\n',
        'data:{"event":"suspended_task","title":"X","collected":[],"missing":[1]}\n',
        'data:{"event":"suspended_task","title":"X","collected":"x","missing":["CPF"]}\n',
      ]),
    )
    expect(await coletar()).toEqual([])
  })

  it('retomar a tarefa faz POST sem corpo em /ai/suspended-task/resume, com Authorization', async () => {
    setTokens('token-9')
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => respostaSse(['data:{"delta":"ok"}\n', LINHA_TAREFA]))
    const eventos: EventoAssistente[] = []
    for await (const e of retomarTarefa(new AbortController().signal)) eventos.push(e)

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain('/ai/suspended-task/resume')
    expect(init.method).toBe('POST')
    expect(init.body).toBeUndefined()
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token-9')
    expect(eventos.map((e) => e.tipo)).toEqual(['delta', 'tarefa_em_espera'])
  })

  it('descartar a tarefa faz DELETE em /ai/suspended-task e lê o stream', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => respostaSse(['data:{"delta":"Tarefa descartada."}\n']))
    const eventos: EventoAssistente[] = []
    for await (const e of descartarTarefa(new AbortController().signal)) eventos.push(e)

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toMatch(/\/ai\/suspended-task$/)
    expect(init.method).toBe('DELETE')
    expect(eventos).toEqual([{ tipo: 'delta', texto: 'Tarefa descartada.' }])
  })
})
