import { act, render, waitFor } from '@testing-library/react'
import { useContext } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EventoAssistente, TarefaEmEspera } from '@/api/assistente'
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

function montar() {
  const captura = {} as {
    acoes: NonNullable<React.ContextType<typeof AssistenteAcoesContext>>
    estado: NonNullable<React.ContextType<typeof AssistenteEstadoContext>>
  }
  function Espiao() {
    captura.acoes = useContext(AssistenteAcoesContext)!
    captura.estado = useContext(AssistenteEstadoContext)!
    return null
  }
  render(
    <AssistenteProvider>
      <Espiao />
    </AssistenteProvider>,
  )
  return captura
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
})
