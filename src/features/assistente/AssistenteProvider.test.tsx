import { act, renderHook, waitFor } from '@testing-library/react'
import { useContext } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EventoAssistente, TarefaEmEspera } from '@/api/assistente'
import { ApiError } from '@/api/client'
import { AssistenteProvider } from './AssistenteProvider'
import { AssistenteAcoesContext, AssistenteEstadoContext } from './assistente-context'

const api = vi.hoisted(() => ({
  enviarMensagemAssistente: vi.fn(),
  retomarTarefa: vi.fn(),
  descartarTarefa: vi.fn(),
  decidirAcao: vi.fn(),
}))
vi.mock('@/api/assistente', () => api)
vi.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ user: null }) }))

const TAREFA: TarefaEmEspera = {
  titulo: 'cadastro de fazenda',
  informado: [{ rotulo: 'Nome', valor: 'Esperança' }],
  faltam: ['Área'],
}

async function* fluxo(...eventos: EventoAssistente[]) {
  for (const evento of eventos) yield evento
}

// eslint-disable-next-line require-yield
async function* fluxoQueFalha(erro: Error): AsyncGenerator<EventoAssistente> {
  throw erro
}

function montar() {
  const { result } = renderHook(
    () => ({
      acoes: useContext(AssistenteAcoesContext)!,
      estado: useContext(AssistenteEstadoContext)!,
    }),
    { wrapper: AssistenteProvider },
  )
  // Getters, não cópia: cada leitura vê o estado e as ações do render mais recente.
  return {
    get acoes() {
      return result.current.acoes
    },
    get estado() {
      return result.current.estado
    },
  }
}

const cartaoAtual = (c: ReturnType<typeof montar>) =>
  c.estado.mensagens.find((m) => m.tarefaEmEspera)?.tarefaEmEspera ?? null

describe('AssistenteProvider: tarefa em espera', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('resposta com o aviso guarda o cartão na mensagem', async () => {
    api.enviarMensagemAssistente.mockReturnValue(
      fluxo(
        { tipo: 'delta', texto: 'Certo.' },
        { tipo: 'tarefa_em_espera', tarefa: TAREFA },
      ),
    )
    const c = montar()

    act(() => c.acoes.enviar('mudei de assunto'))

    await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))
  })

  it('resposta que termina sem o aviso encerra o cartão', async () => {
    api.enviarMensagemAssistente
      .mockReturnValueOnce(fluxo({ tipo: 'tarefa_em_espera', tarefa: TAREFA }))
      .mockReturnValueOnce(fluxo({ tipo: 'delta', texto: 'Essa tarefa expirou.' }))
    const c = montar()
    act(() => c.acoes.enviar('primeiro'))
    await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))

    act(() => c.acoes.enviar('segundo'))

    await waitFor(() => expect(c.estado.enviando).toBe(false))
    expect(cartaoAtual(c)).toBeNull()
  })

  it('retomarTarefa encerra o cartão ao começar e mostra a resposta do stream', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(
      fluxo({ tipo: 'tarefa_em_espera', tarefa: TAREFA }),
    )
    api.retomarTarefa.mockReturnValueOnce(
      fluxo({ tipo: 'delta', texto: 'Voltando ao cadastro.' }),
    )
    const c = montar()
    act(() => c.acoes.enviar('primeiro'))
    await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))

    act(() => c.acoes.retomarTarefa())

    expect(cartaoAtual(c)).toBeNull()
    await waitFor(() => expect(c.estado.enviando).toBe(false))
    expect(api.retomarTarefa).toHaveBeenCalledTimes(1)
    expect(c.estado.mensagens.at(-1)?.texto).toBe('Voltando ao cadastro.')
    expect(c.estado.mensagens.at(-1)?.papel).toBe('assistente')
  })

  it('descartarTarefa encerra o cartão ao começar e mostra a resposta do stream', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(
      fluxo({ tipo: 'tarefa_em_espera', tarefa: TAREFA }),
    )
    api.descartarTarefa.mockReturnValueOnce(
      fluxo({ tipo: 'delta', texto: 'Tarefa descartada.' }),
    )
    const c = montar()
    act(() => c.acoes.enviar('primeiro'))
    await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))

    act(() => c.acoes.descartarTarefa())

    expect(cartaoAtual(c)).toBeNull()
    await waitFor(() => expect(c.estado.enviando).toBe(false))
    expect(api.descartarTarefa).toHaveBeenCalledTimes(1)
    expect(c.estado.mensagens.at(-1)?.texto).toBe('Tarefa descartada.')
  })

  it('retomar cujo stream devolve o aviso de novo mostra o cartão na resposta nova', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(
      fluxo({ tipo: 'tarefa_em_espera', tarefa: TAREFA }),
    )
    const outra = { ...TAREFA, titulo: 'cadastro de talhão' }
    api.retomarTarefa.mockReturnValueOnce(
      fluxo({ tipo: 'tarefa_em_espera', tarefa: outra }),
    )
    const c = montar()
    act(() => c.acoes.enviar('primeiro'))
    await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))

    act(() => c.acoes.retomarTarefa())

    await waitFor(() => expect(cartaoAtual(c)).toEqual(outra))
    expect(c.estado.mensagens.filter((m) => m.tarefaEmEspera)).toHaveLength(1)
  })

  it.each([
    ['retomarTarefa', 'retomarTarefa'],
    ['descartarTarefa', 'descartarTarefa'],
  ] as const)(
    '%s que falha na rede devolve o cartão, porque a tarefa segue no servidor',
    async (_nome, acao) => {
      api.enviarMensagemAssistente.mockReturnValueOnce(
        fluxo({ tipo: 'tarefa_em_espera', tarefa: TAREFA }),
      )
      api[acao].mockReturnValueOnce(fluxoQueFalha(new Error('rede caiu')))
      const c = montar()
      act(() => c.acoes.enviar('primeiro'))
      await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))

      act(() => c.acoes[acao]())
      expect(cartaoAtual(c)).toBeNull()

      await waitFor(() => expect(c.estado.enviando).toBe(false))
      expect(cartaoAtual(c)).toEqual(TAREFA)
      expect(c.estado.mensagens.filter((m) => m.tarefaEmEspera)).toHaveLength(1)
      expect(c.estado.mensagens.at(-1)?.erro).toBe(
        'Não foi possível falar com o assistente. Verifique sua conexão.',
      )
    },
  )

  it('falha de retomar com erro do servidor (429) também devolve o cartão', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(
      fluxo({ tipo: 'tarefa_em_espera', tarefa: TAREFA }),
    )
    api.retomarTarefa.mockReturnValueOnce(
      fluxoQueFalha(new ApiError('Muitas mensagens em pouco tempo.', 429)),
    )
    const c = montar()
    act(() => c.acoes.enviar('primeiro'))
    await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))

    act(() => c.acoes.retomarTarefa())

    await waitFor(() => expect(c.estado.enviando).toBe(false))
    expect(cartaoAtual(c)).toEqual(TAREFA)
    expect(c.estado.mensagens.at(-1)?.erro).toBe('Muitas mensagens em pouco tempo.')
  })

  it('falha de um envio comum não inventa cartão', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(
      fluxoQueFalha(new Error('rede caiu')),
    )
    const c = montar()

    act(() => c.acoes.enviar('oi'))

    await waitFor(() => expect(c.estado.enviando).toBe(false))
    expect(cartaoAtual(c)).toBeNull()
  })
})

describe('AssistenteProvider: gerar de novo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('reenvia a última pergunta e troca a resposta, sem repetir a pergunta na tela', async () => {
    api.enviarMensagemAssistente
      .mockReturnValueOnce(fluxo({ tipo: 'delta', texto: 'Primeira resposta.' }))
      .mockReturnValueOnce(fluxo({ tipo: 'delta', texto: 'Segunda resposta.' }))
    const c = montar()
    act(() => c.acoes.enviar('Qual a área?'))
    await waitFor(() => expect(c.estado.enviando).toBe(false))

    act(() => c.acoes.gerarDeNovo())

    await waitFor(() => expect(c.estado.enviando).toBe(false))
    expect(api.enviarMensagemAssistente).toHaveBeenCalledTimes(2)
    expect(api.enviarMensagemAssistente.mock.calls[1]?.[0]).toMatchObject({ mensagem: 'Qual a área?' })
    expect(c.estado.mensagens.map((m) => [m.papel, m.texto])).toEqual([
      ['usuario', 'Qual a área?'],
      ['assistente', 'Segunda resposta.'],
    ])
  })

  it('não faz nada quando a última pergunta tinha anexo', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(fluxo({ tipo: 'delta', texto: 'Li o arquivo.' }))
    const c = montar()
    act(() => c.acoes.enviar('Veja', { base64: 'AAAA', mimeType: 'application/pdf', nome: 'laudo.pdf' }))
    await waitFor(() => expect(c.estado.enviando).toBe(false))

    act(() => c.acoes.gerarDeNovo())

    expect(api.enviarMensagemAssistente).toHaveBeenCalledTimes(1)
    expect(c.estado.mensagens).toHaveLength(2)
  })
})

describe('AssistenteProvider: gerar de novo recusa resposta com cartão', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('com o cartão da tarefa em espera, não reenvia nem apaga a resposta', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(
      fluxo({ tipo: 'delta', texto: 'Certo.' }, { tipo: 'tarefa_em_espera', tarefa: TAREFA }),
    )
    const c = montar()
    act(() => c.acoes.enviar('mudei de assunto'))
    await waitFor(() => expect(cartaoAtual(c)).toEqual(TAREFA))

    act(() => c.acoes.gerarDeNovo())

    expect(api.enviarMensagemAssistente).toHaveBeenCalledTimes(1)
    expect(c.estado.mensagens).toHaveLength(2)
  })

  it('com o cartão de confirmação, não reenvia nem apaga a resposta', async () => {
    api.enviarMensagemAssistente.mockReturnValueOnce(
      fluxo(
        { tipo: 'delta', texto: 'Posso salvar?' },
        {
          tipo: 'acao_pendente',
          acao: { id: 'a1', tipo: 'editar', resumo: ['Fazenda: Esperança'], link: null, venceEm: '2099-01-01T12:00:00Z' },
        },
      ),
    )
    const c = montar()
    act(() => c.acoes.enviar('edita a fazenda'))
    await waitFor(() => expect(c.estado.mensagens.at(-1)?.acao).toBeTruthy())

    act(() => c.acoes.gerarDeNovo())

    expect(api.enviarMensagemAssistente).toHaveBeenCalledTimes(1)
    expect(c.estado.mensagens).toHaveLength(2)
  })
})
