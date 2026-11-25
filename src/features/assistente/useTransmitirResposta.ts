import { useCallback, useRef, type Dispatch } from 'react'
import type { AcaoConversa } from './conversaReducer'
import { mensagemDoErro, type EventoAssistente } from './data/assistente'
import { eventoParaAcao } from './eventoParaAcao'
import { gerarId } from './novaMensagem'

export type AbrirFluxo = (signal: AbortSignal) => AsyncIterable<EventoAssistente>
/** Chamado com o id da resposta que falhou de verdade (rede, 5xx, 429, tempo esgotado); cancelar não conta. */
export type AoFalhar = (idResposta: string) => void

const TEMPO_LIMITE_MS = 60_000
/** Motivo do abort disparado pelo watchdog — distingue de cancelamento manual no catch. */
const MOTIVO_TEMPO_LIMITE = Symbol('tempo-limite')

/**
 * Consome um stream do assistente numa mensagem nova de resposta: o buffer de texto, o watchdog de
 * silêncio, o cancelamento e a falha. Serve ao envio de texto e às ações do cartão de tarefa em
 * espera (retomar, descartar): mesma resposta, mesma fila.
 */
export function useTransmitirResposta(dispatch: Dispatch<AcaoConversa>) {
  const controladorRef = useRef<AbortController | null>(null)

  const transmitir = useCallback((abrirFluxo: AbrirFluxo, aoFalhar?: AoFalhar) => {
    const idResposta = gerarId()
    dispatch({ tipo: 'INICIAR_RESPOSTA', id: idResposta })

    const controlador = new AbortController()
    controladorRef.current = controlador

    /*
     * Watchdog: reinicia a cada evento (delta ou ferramenta) recebido. Se o
     * stream ficar 60s sem emitir nada — travou aberto, o que o `finally`
     * sozinho não cobre — aborta com um motivo distinto do cancelamento
     * manual, pra mostrar uma mensagem diferente ("demorou demais" em vez de
     * "interrompida pelo usuário").
     */
    let temporizador: ReturnType<typeof setTimeout> | undefined = undefined
    function reiniciarTemporizador() {
      clearTimeout(temporizador)
      temporizador = setTimeout(() => controlador.abort(MOTIVO_TEMPO_LIMITE), TEMPO_LIMITE_MS)
    }
    reiniciarTemporizador()

    /*
     * Throttle de 60ms: acumula deltas num buffer e só despacha em lote, em
     * vez de um dispatch (e re-render) por token — evita o O(n²) do legado.
     * setTimeout, não requestAnimationFrame: rAF congela em aba oculta, e o
     * usuário pode trocar de aba no meio da resposta (é justamente o cenário
     * que a arquitetura sem Service Worker precisa sobreviver).
     */
    let bufferTexto = ''
    let temporizadorFlush: ReturnType<typeof setTimeout> | null = null
    function flushTexto() {
      if (temporizadorFlush) {
        clearTimeout(temporizadorFlush)
        temporizadorFlush = null
      }
      if (bufferTexto) {
        dispatch({ tipo: 'ACRESCENTAR_TEXTO', id: idResposta, texto: bufferTexto })
        bufferTexto = ''
      }
    }

    void (async () => {
      try {
        let viuTarefaEmEspera = false
        for await (const evento of abrirFluxo(controlador.signal)) {
          reiniciarTemporizador()
          if (evento.tipo === 'delta') {
            bufferTexto += evento.texto
            temporizadorFlush ??= setTimeout(flushTexto, 60)
          } else {
            // Cartão muda a ordem visual (vem antes do texto que chega depois) — esvazia o buffer primeiro.
            flushTexto()
            if (evento.tipo === 'tarefa_em_espera') viuTarefaEmEspera = true
            dispatch(eventoParaAcao(evento, idResposta))
          }
        }
        flushTexto()
        /*
         * O servidor repete o aviso em toda resposta enquanto segura a tarefa. Resposta que
         * termina sem ele quer dizer que a tarefa acabou (retomada por texto, trocada ou vencida).
         */
        if (!viuTarefaEmEspera) dispatch({ tipo: 'TAREFA_ENCERRADA' })
        dispatch({ tipo: 'FINALIZAR', id: idResposta })
      } catch (error) {
        flushTexto()
        if (controlador.signal.aborted) {
          if (controlador.signal.reason === MOTIVO_TEMPO_LIMITE) {
            dispatch({
              tipo: 'FALHAR',
              id: idResposta,
              erro: 'A resposta demorou demais e foi interrompida.',
            })
            aoFalhar?.(idResposta)
          } else {
            dispatch({ tipo: 'INTERROMPER', id: idResposta })
          }
        } else {
          dispatch({
            tipo: 'FALHAR',
            id: idResposta,
            erro: mensagemDoErro(error, 'Não foi possível falar com o assistente. Verifique sua conexão.'),
          })
          aoFalhar?.(idResposta)
        }
      } finally {
        clearTimeout(temporizador)
        controladorRef.current = null
      }
    })()
  }, [dispatch])

  const cancelar = useCallback(() => {
    controladorRef.current?.abort()
  }, [])

  return { transmitir, cancelar }
}
