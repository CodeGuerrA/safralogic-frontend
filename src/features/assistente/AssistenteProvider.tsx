import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { AssistenteAcoesContext, AssistenteEstadoContext, type AnexoPendente } from './assistente-context'
import { desfechoDaDecisao } from './desfechoDaDecisao'
import {
  decidirAcao,
  descartarTarefa as descartarTarefaNoServidor,
  enviarMensagemAssistente,
  mensagemDoErro,
  retomarTarefa as retomarTarefaNoServidor,
  type DecisaoAcao,
  type TarefaEmEspera,
} from './data/assistente'
import { mensagemVazia, gerarId } from './novaMensagem'
import { useTransmitirResposta, type AbrirFluxo } from './useTransmitirResposta'
import { conversaReducer, ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { carregarAberto, carregarHistorico, limparHistorico, salvarAberto, salvarHistorico } from './historico'
import type { AcaoNaMensagem } from './tipos'

export function AssistenteProvider({ children }: { readonly children: ReactNode }) {
  const { user } = useAuth()
  const [estado, dispatch] = useReducer(conversaReducer, undefined, () => ({
    ...ESTADO_INICIAL_CONVERSA,
    mensagens: user ? carregarHistorico(user.userId) : [],
    aberto: carregarAberto(),
  }))
  const { transmitir, cancelar } = useTransmitirResposta(dispatch)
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
          mensagem: mensagemDoErro(error, 'Não foi possível falar com o sistema. Verifique sua conexão e tente de novo.'),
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
