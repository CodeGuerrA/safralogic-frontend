import { afterEach, describe, expect, it, vi } from 'vitest'
import { decidirAcao, enviarMensagemAssistente, linkInterno, type EventoAssistente } from './assistente'

function respostaSse(linhas: string[]) {
  const codificador = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    start(controlador) {
      controlador.enqueue(codificador.encode(linhas.map((l) => `data:${l}\n`).join('')))
      controlador.close()
    },
  })
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
}

async function eventosDe(linhas: string[]): Promise<EventoAssistente[]> {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => respostaSse(linhas))
  const eventos: EventoAssistente[] = []
  for await (const e of enviarMensagemAssistente(
    { mensagem: 'oi', arquivoBase64: null, mimeType: null },
    new AbortController().signal,
  )) {
    eventos.push(e)
  }
  return eventos
}

const PROPOSTA = {
  event: 'pending_action',
  id: 'a1',
  type: 'RESCHEDULE',
  summary: ['Operação: Pulverização', 'Nova data: 20/11/2026'],
  link: '/talhoes/7',
  expiresAt: '2026-11-16T15:10:00Z',
}

describe('eventos de proposta e de escolhas', () => {
  afterEach(() => vi.restoreAllMocks())

  it('traduz a proposta do servidor para o cartão', async () => {
    const [evento] = await eventosDe([JSON.stringify(PROPOSTA)])
    expect(evento).toEqual({
      tipo: 'acao_pendente',
      acao: {
        id: 'a1',
        tipo: 'reagendar',
        resumo: ['Operação: Pulverização', 'Nova data: 20/11/2026'],
        link: '/talhoes/7',
        venceEm: '2026-11-16T15:10:00Z',
        entradaExigida: null,
      },
    })
  })

  it('proposta que pede o documento marca o campo do cartão', async () => {
    const [evento] = await eventosDe([JSON.stringify({ ...PROPOSTA, type: 'CREATE', requiredInput: 'DOCUMENT' })])
    expect(evento).toMatchObject({ tipo: 'acao_pendente', acao: { tipo: 'criar', entradaExigida: 'documento' } })
  })

  it('descarta proposta de tipo fora da lista fechada (apagar não existe)', async () => {
    expect(await eventosDe([JSON.stringify({ ...PROPOSTA, type: 'DELETE' })])).toEqual([])
  })

  it('descarta proposta sem id ou com resumo malformado', async () => {
    expect(
      await eventosDe([
        JSON.stringify({ ...PROPOSTA, id: '' }),
        JSON.stringify({ ...PROPOSTA, summary: [1, 2] }),
        JSON.stringify({ ...PROPOSTA, expiresAt: 'amanhã' }),
      ]),
    ).toEqual([])
  })

  it('não aceita link para fora do portal', async () => {
    const eventos = await eventosDe([
      JSON.stringify({ ...PROPOSTA, link: '//outro.site/x' }),
      JSON.stringify({ ...PROPOSTA, link: 'https://outro.site' }),
    ])
    expect(eventos.map((e) => (e.tipo === 'acao_pendente' ? e.acao.link : 'x'))).toEqual([null, null])
  })

  it('lê as escolhas e ignora itens incompletos', async () => {
    const [evento] = await eventosDe([
      JSON.stringify({
        event: 'choices',
        items: [{ label: 'Talhão 1, Fazenda Boa Vista', value: 'f-1' }, { label: 'sem valor' }],
      }),
    ])
    expect(evento).toEqual({
      tipo: 'escolhas',
      itens: [{ rotulo: 'Talhão 1, Fazenda Boa Vista', valor: 'f-1', detalhe: null }],
    })
  })
})

describe('decidirAcao', () => {
  afterEach(() => vi.restoreAllMocks())

  function responderJson(status: number, corpo: unknown) {
    return vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response(JSON.stringify(corpo), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }))
  }

  it('Confirmar com documento manda só o documento no corpo', async () => {
    const fetchMock = responderJson(200, { status: 'SAVED', message: 'Produtor cadastrado.' })

    await decidirAcao('a1', 'confirmar', '529.982.247-25')

    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(JSON.parse(String(init?.body))).toEqual({ document: '529.982.247-25' })
  })

  it('manda só o id no caminho, sem corpo com tipo ou dados', async () => {
    const fetchMock = responderJson(200, {
      status: 'SAVED',
      message: 'Operação remarcada.',
      link: '/talhoes/7',
      undoActionId: 'u1',
    })

    const resposta = await decidirAcao('a1', 'confirmar')

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toMatch(/\/ai\/actions\/a1\/confirm$/)
    expect(init?.method).toBe('POST')
    expect(init?.body ?? null).toBeNull()
    expect(resposta).toEqual({
      situacao: 'salva',
      mensagem: 'Operação remarcada.',
      link: '/talhoes/7',
      idDesfazer: 'u1',
    })
  })

  it('trata 404 como pedido vencido ou já usado', async () => {
    responderJson(404, { message: 'Not found' })
    const resposta = await decidirAcao('a1', 'confirmar')
    expect(resposta.situacao).toBe('vencida')
    expect(resposta.mensagem).toMatch(/Peça de novo/)
  })

  it('devolve a falha de negócio com o motivo do servidor', async () => {
    responderJson(200, { status: 'FAILED', message: 'Esta safra já foi encerrada.' })
    expect(await decidirAcao('a1', 'confirmar')).toMatchObject({
      situacao: 'falhou',
      mensagem: 'Esta safra já foi encerrada.',
    })
  })
})

describe('linkInterno', () => {
  it.each([
    '/\\evil.com',
    '/\\\\evil.com',
    '//evil.com',
    '/%5Cevil.com/../x\\y',
    'https://evil.com',
    'javascript:alert(1)',
    '/fazendas/12\n',
    '/fazendas/12\t',
    '/a/..//evil.com',
    '/./ /evil.com',
    '/a/%2e%2e//evil.com',
    '/a//b',
    '/a/../b',
    '/a/%2E%2e/b',
    '/a/./b',
    '',
  ])('recusa %j', (link) => {
    expect(linkInterno(link)).toBeNull()
  })

  it('recusa o que não é texto', () => {
    expect(linkInterno(null)).toBeNull()
    expect(linkInterno(42)).toBeNull()
  })

  it('aceita caminho com busca e âncora e devolve pathname, busca e âncora', () => {
    expect(linkInterno('/fazendas/12?aba=talhoes#x')).toBe('/fazendas/12?aba=talhoes#x')
    expect(linkInterno('/talhoes/7')).toBe('/talhoes/7')
    expect(linkInterno('/a/b.c?next=/x//y#z')).toBe('/a/b.c?next=/x//y#z')
  })
})
