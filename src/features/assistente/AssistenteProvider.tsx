import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import {
  decidirAcao,
  descartarTarefa as descartarTarefaNoServidor,
  enviarMensagemAssistente,
  retomarTarefa as retomarTarefaNoServidor,
  type DecisaoAcao,
  type EventoAssistente,
  type TarefaEmEspera,
} from '@/api/assistente'
import { ApiError } from '@/api/client'
import { useAuth } from '@/features/auth/useAuth'
import { AssistenteAcoesContext, AssistenteEstadoContext, type AnexoPendente } from './assistente-context'
import { desfechoDaDecisao } from './desfechoDaDecisao'
import { conversaReducer, ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { carregarAberto, carregarHistorico, limparHistorico, salvarAberto, salvarHistorico } from './historico'
import type { AcaoNaMensagem, MensagemChat } from './tipos'

function gerarId() {
  return `msg-${crypto.randomUUID()}`
}

type AbrirFluxo = (signal: AbortSignal) => AsyncIterable<EventoAssistente>
/** Chamado com o id da resposta que falhou de verdade (rede, 5xx, 429, tempo esgotado); cancelar não conta. */
type AoFalhar = (idResposta: string) => void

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

export function AssistenteProvider({ children }: { readonly children: ReactNode }) {
  const { user } = useAuth()
  const [estado, dispatch] = useReducer(conversaReducer, undefined, () => ({
    ...ESTADO_INICIAL_CONVERSA,
    mensagens: user ? carregarHistorico(user.userId) : [],
    aberto: carregarAberto(),
  }))
  const controladorRef = useRef<AbortController | null>(null)
  /* O cartão que está na tela, para devolvê-lo se retomar ou descartar falhar (a tarefa segue no servidor). */
  const tarefaNaTelaRef = useRef<TarefaEmEspera | null>(null)
  useEffect(() => {
    tarefaNaTelaRef.current = estado.mensagens.find((m) => m.tarefaEmEspera)?.tarefaEmEspera ?? null
  }, [estado.mensagens])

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

  /*
   * Consome um stream do assistente numa mensagem nova de resposta. Serve ao envio de texto e
   * às ações do cartão de tarefa em espera (retomar, descartar): mesma resposta, mesma fila.
   */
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
            if (evento.tipo === 'ferramenta') {
              dispatch({ tipo: 'FERRAMENTA', id: idResposta, nome: evento.nome, estado: evento.estado })
            } else if (evento.tipo === 'acao_pendente') {
              dispatch({ tipo: 'ACAO_PENDENTE', id: idResposta, acao: evento.acao })
            } else if (evento.tipo === 'tarefa_em_espera') {
              viuTarefaEmEspera = true
              dispatch({ tipo: 'TAREFA_EM_ESPERA', id: idResposta, tarefa: evento.tarefa })
            } else {
              dispatch({ tipo: 'ESCOLHAS', id: idResposta, itens: evento.itens })
            }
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
            erro:
              error instanceof ApiError
                ? error.message
                : 'Não foi possível falar com o assistente. Verifique sua conexão.',
          })
          aoFalhar?.(idResposta)
        }
      } finally {
        clearTimeout(temporizador)
        controladorRef.current = null
      }
    })()
  }, [])

  const enviar = useCallback(
    (texto: string, anexo?: AnexoPendente) => {
      dispatch({ tipo: 'ENVIAR_USUARIO', mensagem: mensagemVazia(gerarId(), 'usuario', texto, anexo ?? null) })
      transmitir((signal) =>
        enviarMensagemAssistente(
          { mensagem: texto, arquivoBase64: anexo?.base64 ?? null, mimeType: anexo?.mimeType ?? null },
          signal,
        ),
      )
    },
    [transmitir],
  )

  /* O cartão some ao primeiro clique: a resposta nova ou o próximo aviso do servidor decide o que vem depois. */
  const agirNaTarefa = useCallback(
    (abrirFluxo: AbrirFluxo) => {
      const tarefa = tarefaNaTelaRef.current
      dispatch({ tipo: 'TAREFA_ENCERRADA' })
      // Se a chamada não chegou ao servidor, a tarefa continua lá: o cartão volta, abaixo do erro.
      transmitir(abrirFluxo, (idResposta) => {
        if (tarefa) dispatch({ tipo: 'TAREFA_EM_ESPERA', id: idResposta, tarefa })
      })
    },
    [transmitir],
  )

  const retomarTarefa = useCallback(() => agirNaTarefa(retomarTarefaNoServidor), [agirNaTarefa])

  const descartarTarefa = useCallback(() => agirNaTarefa(descartarTarefaNoServidor), [agirNaTarefa])

  const cancelar = useCallback(() => {
    controladorRef.current?.abort()
  }, [])

  /*
   * Confirmar e Descartar mandam o id da proposta; Desfazer manda o id da ação
   * inversa que voltou no Salvo. O cartão é sempre achado pelo id da proposta,
   * então os três desfechos ficam no mesmo cartão.
   */
  const decidir = useCallback(async (acao: AcaoNaMensagem, decisao: DecisaoAcao) => {
    const idEnviado = decisao === 'desfazer' ? acao.idDesfazer : acao.id
    if (!idEnviado) return
    dispatch({ tipo: 'ATUALIZAR_ACAO', idAcao: acao.id, mudanca: { situacao: 'enviando', mensagem: null } })
    try {
      const resposta = await decidirAcao(idEnviado, decisao)
      dispatch({ tipo: 'ATUALIZAR_ACAO', idAcao: acao.id, mudanca: desfechoDaDecisao(acao, decisao, resposta) })
    } catch (error) {
      // Rede ou 5xx: a proposta pode seguir valendo, então volta a esperar o clique com o motivo à vista.
      dispatch({
        tipo: 'ATUALIZAR_ACAO',
        idAcao: acao.id,
        mudanca: {
          situacao: decisao === 'desfazer' ? 'salva' : 'aguardando',
          mensagem:
            error instanceof ApiError
              ? error.message
              : 'Não foi possível falar com o sistema. Verifique sua conexão e tente de novo.',
        },
      })
    }
  }, [])

  const abrir = useCallback(() => dispatch({ tipo: 'ABRIR' }), [])
  const fechar = useCallback(() => dispatch({ tipo: 'FECHAR' }), [])
  const limpar = useCallback(() => {
    dispatch({ tipo: 'LIMPAR' })
    if (user) limparHistorico(user.userId)
  }, [user])

  const acoes = useMemo(
    () => ({ enviar, retomarTarefa, descartarTarefa, cancelar, decidir, abrir, fechar, limpar }),
    [enviar, retomarTarefa, descartarTarefa, cancelar, decidir, abrir, fechar, limpar],
  )

  return (
    <AssistenteAcoesContext.Provider value={acoes}>
      <AssistenteEstadoContext.Provider value={estado}>{children}</AssistenteEstadoContext.Provider>
    </AssistenteAcoesContext.Provider>
  )
}
