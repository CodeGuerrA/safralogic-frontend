import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { enviarMensagemAssistente } from '@/api/assistente'
import { ApiError } from '@/api/client'
import { useAuth } from '@/features/auth/useAuth'
import { AssistenteAcoesContext, AssistenteEstadoContext, type AnexoPendente } from './assistente-context'
import { conversaReducer, ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { carregarAberto, carregarHistorico, limparHistorico, salvarAberto, salvarHistorico } from './historico'
import type { MensagemChat } from './tipos'

function gerarId() {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

const TEMPO_LIMITE_MS = 60_000
/** Motivo do abort disparado pelo watchdog — distingue de cancelamento manual no catch. */
const MOTIVO_TEMPO_LIMITE = Symbol('tempo-limite')

function mensagemVazia(id: string, papel: MensagemChat['papel'], texto: string, anexo: AnexoPendente | null = null): MensagemChat {
  return {
    id,
    papel,
    texto,
    ferramentas: [],
    anexo: anexo ? { nome: anexo.nome } : null,
    interrompida: false,
    erro: null,
    criadaEm: Date.now(),
  }
}

export function AssistenteProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [estado, dispatch] = useReducer(conversaReducer, undefined, () => ({
    ...ESTADO_INICIAL_CONVERSA,
    mensagens: user ? carregarHistorico(user.userId) : [],
    aberto: carregarAberto(),
  }))
  const controladorRef = useRef<AbortController | null>(null)

  /*
   * Troca de usuário sem reload de página (logout + login com outra conta):
   * zera a conversa da conta anterior e carrega o histórico da nova — nunca
   * mistura os dois. `useRef` guarda o último userId visto pra detectar só
   * a transição, não todo re-render.
   */
  const ultimoUserIdRef = useRef(user?.userId)
  useEffect(() => {
    if (user?.userId === ultimoUserIdRef.current) return
    ultimoUserIdRef.current = user?.userId
    dispatch({ tipo: 'TROCAR_USUARIO' })
    if (user) dispatch({ tipo: 'CARREGAR_HISTORICO', mensagens: carregarHistorico(user.userId) })
  }, [user])

  /*
   * Persiste só na transição (mensagem nova ou fim de resposta), nunca por
   * token — ver o throttle de streaming em `enviar` pra mais contexto.
   */
  useEffect(() => {
    if (!user || estado.enviando) return
    salvarHistorico(user.userId, estado.mensagens)
  }, [user, estado.mensagens, estado.enviando])

  useEffect(() => {
    salvarAberto(estado.aberto)
  }, [estado.aberto])

  const enviar = useCallback((texto: string, anexo?: AnexoPendente) => {
    const idUsuario = gerarId()
    dispatch({ tipo: 'ENVIAR_USUARIO', mensagem: mensagemVazia(idUsuario, 'usuario', texto, anexo ?? null) })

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
        for await (const evento of enviarMensagemAssistente(
          {
            mensagem: texto,
            arquivoBase64: anexo?.base64 ?? null,
            mimeType: anexo?.mimeType ?? null,
          },
          controlador.signal,
        )) {
          reiniciarTemporizador()
          if (evento.tipo === 'delta') {
            bufferTexto += evento.texto
            temporizadorFlush ??= setTimeout(flushTexto, 60)
          } else {
            // Ferramenta muda a ordem visual (card antes do texto que vem depois) — esvazia o buffer primeiro.
            flushTexto()
            dispatch({
              tipo: 'FERRAMENTA',
              id: idResposta,
              nome: evento.nome,
              estado: evento.estado,
            })
          }
        }
        flushTexto()
        dispatch({ tipo: 'FINALIZAR', id: idResposta })
      } catch (erro) {
        flushTexto()
        if (controlador.signal.aborted) {
          if (controlador.signal.reason === MOTIVO_TEMPO_LIMITE) {
            dispatch({
              tipo: 'FALHAR',
              id: idResposta,
              erro: 'A resposta demorou demais e foi interrompida.',
            })
          } else {
            dispatch({ tipo: 'INTERROMPER', id: idResposta })
          }
        } else {
          dispatch({
            tipo: 'FALHAR',
            id: idResposta,
            erro:
              erro instanceof ApiError
                ? erro.message
                : 'Não foi possível falar com o assistente. Verifique sua conexão.',
          })
        }
      } finally {
        clearTimeout(temporizador)
        controladorRef.current = null
      }
    })()
  }, [])

  const cancelar = useCallback(() => {
    controladorRef.current?.abort()
  }, [])

  const abrir = useCallback(() => dispatch({ tipo: 'ABRIR' }), [])
  const fechar = useCallback(() => dispatch({ tipo: 'FECHAR' }), [])
  const limpar = useCallback(() => {
    dispatch({ tipo: 'LIMPAR' })
    if (user) limparHistorico(user.userId)
  }, [user])

  const acoes = useMemo(
    () => ({ enviar, cancelar, abrir, fechar, limpar }),
    [enviar, cancelar, abrir, fechar, limpar],
  )

  return (
    <AssistenteAcoesContext.Provider value={acoes}>
      <AssistenteEstadoContext.Provider value={estado}>{children}</AssistenteEstadoContext.Provider>
    </AssistenteAcoesContext.Provider>
  )
}
