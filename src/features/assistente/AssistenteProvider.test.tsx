import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useContext, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AcaoPendente, EventoAssistente, TarefaEmEspera } from '@/api/assistente'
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
  const queryClient = new QueryClient()
  const { result } = renderHook(
    () => ({
      acoes: useContext(AssistenteAcoesContext)!,
      estado: useContext(AssistenteEstadoContext)!,
    }),
    {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <AssistenteProvider>{children}</AssistenteProvider>
        </QueryClientProvider>
      ),
    },
  )
  // Getters, não cópia: cada leitura vê o estado e as ações do render mais recente.
  return {
    queryClient,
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


describe('AssistenteProvider: decidir a ação do cartão', () => {
  const PROPOSTA: AcaoPendente = {
    id: 'a1',
    tipo: 'reagendar',
    resumo: ['Operação: Plantio no talhão T1', 'De: 13/11/2026 às 07:00', 'Para: 09/12/2026 às 14:00'],
    link: '/talhoes/7?aba=operacoes',
    venceEm: '2099-01-01T00:00:00Z',
    entradaExigida: null,
  }
  const SALVA = {
    situacao: 'salva',
    mensagem: 'Operação reagendada para 09/12/2026 às 14:00.',
    link: '/talhoes/7?aba=operacoes',
    idDesfazer: 'u1',
  }
  const cartao = (c: ReturnType<typeof montar>) => c.estado.mensagens.find((m) => m.acao)?.acao ?? null

  async function comCartaoSalvo() {
    api.enviarMensagemAssistente.mockReturnValueOnce(fluxo({ tipo: 'acao_pendente', acao: PROPOSTA }))
    const c = montar()
    const invalidar = vi.spyOn(c.queryClient, 'invalidateQueries')
    act(() => c.acoes.enviar('remarca o plantio'))
    await waitFor(() => expect(cartao(c)?.situacao).toBe('aguardando'))
    api.decidirAcao.mockResolvedValueOnce(SALVA)
    await act(() => c.acoes.decidir(cartao(c)!, 'confirmar'))
    return { c, invalidar }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('confirmar salvo invalida as telas em cache, para o Abrir mostrar o registro já mudado', async () => {
    const { c, invalidar } = await comCartaoSalvo()
    expect(cartao(c)).toMatchObject({ situacao: 'salva', idDesfazer: 'u1' })
    expect(invalidar).toHaveBeenCalledTimes(1)
  })

  it('desfazer que deu certo vira Desfeito com a frase do servidor e invalida as telas de novo', async () => {
    const { c, invalidar } = await comCartaoSalvo()
    api.decidirAcao.mockResolvedValueOnce({
      situacao: 'desfeita',
      mensagem: 'Operação voltou para 13/11/2026 às 07:00.',
      link: '/talhoes/7?aba=operacoes',
      idDesfazer: null,
    })
    await act(() => c.acoes.decidir(cartao(c)!, 'desfazer'))
    expect(api.decidirAcao).toHaveBeenLastCalledWith('u1', 'desfazer', undefined)
    expect(cartao(c)).toMatchObject({
      situacao: 'desfeita',
      mensagem: 'Operação voltou para 13/11/2026 às 07:00.',
      falhaDesfazer: null,
    })
    expect(invalidar).toHaveBeenCalledTimes(2)
  })

  it('desfazer recusado mantém a frase do salvo, guarda o motivo e não invalida nada', async () => {
    const { c, invalidar } = await comCartaoSalvo()
    api.decidirAcao.mockResolvedValueOnce({
      situacao: 'falhou',
      mensagem: 'O registro mudou depois da alteração; o desfazer foi cancelado.',
      link: null,
      idDesfazer: null,
    })
    await act(() => c.acoes.decidir(cartao(c)!, 'desfazer'))
    expect(cartao(c)).toMatchObject({
      situacao: 'salva',
      mensagem: 'Operação reagendada para 09/12/2026 às 14:00.',
      falhaDesfazer: 'O registro mudou depois da alteração; o desfazer foi cancelado.',
      idDesfazer: null,
    })
    expect(invalidar).toHaveBeenCalledTimes(1)
  })

  it('desfazer sem conexão mostra uma frase fixa, nunca o texto cru do erro, e deixa tentar de novo', async () => {
    const { c } = await comCartaoSalvo()
    api.decidirAcao.mockRejectedValueOnce(new ApiError('Internal Server Error', 500))
    await act(() => c.acoes.decidir(cartao(c)!, 'desfazer'))
    expect(cartao(c)).toMatchObject({
      situacao: 'salva',
      mensagem: 'Operação reagendada para 09/12/2026 às 14:00.',
      falhaDesfazer: 'Não foi possível desfazer agora. Verifique sua conexão e tente de novo.',
      idDesfazer: 'u1',
    })
  })
})
