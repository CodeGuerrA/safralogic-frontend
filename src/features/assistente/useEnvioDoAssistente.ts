import { useCallback, useEffect, useRef, type Dispatch } from 'react'
import type { AnexoPendente } from './assistente-context'
import type { AcaoConversa } from './conversaReducer'
import {
  descartarTarefa as descartarTarefaNoServidor,
  enviarMensagemAssistente,
  retomarTarefa as retomarTarefaNoServidor,
  type TarefaEmEspera,
} from './data/assistente'
import { gerarId, mensagemVazia } from './novaMensagem'
import type { MensagemChat } from './tipos'
import { useTransmitirResposta, type AbrirFluxo } from './useTransmitirResposta'

/** O que a pessoa manda ao assistente: texto com anexo, e as duas saídas do cartão de tarefa em espera. */
export function useEnvioDoAssistente(mensagens: MensagemChat[], dispatch: Dispatch<AcaoConversa>) {
  const { transmitir, cancelar } = useTransmitirResposta(dispatch)
  /* O cartão que está na tela, para devolvê-lo se retomar ou descartar falhar (a tarefa segue no servidor). */
  const tarefaNaTelaRef = useRef<TarefaEmEspera | null>(null)
  useEffect(() => {
    tarefaNaTelaRef.current = mensagens.find((m) => m.tarefaEmEspera)?.tarefaEmEspera ?? null
  }, [mensagens])

  /*
   * A última pergunta da pessoa, para "Gerar de novo". Não dá com anexo (o arquivo não fica guardado
   * na conversa) nem quando a última resposta tem cartão de confirmação ou de tarefa em espera:
   * refazê-la apagaria o cartão que ainda vale no servidor.
   */
  const perguntaReenviavelRef = useRef<string | null>(null)
  useEffect(() => {
    const ultimaDaPessoa = mensagens.findLast((m) => m.papel === 'usuario')
    const ultima = mensagens.at(-1)
    const respostaComCartao = ultima?.papel === 'assistente' && (!!ultima.acao || !!ultima.tarefaEmEspera)
    perguntaReenviavelRef.current =
      ultimaDaPessoa && !ultimaDaPessoa.anexo && !respostaComCartao ? ultimaDaPessoa.texto : null
  }, [mensagens])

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
    [dispatch, transmitir],
  )

  const gerarDeNovo = useCallback(() => {
    const pergunta = perguntaReenviavelRef.current
    if (pergunta === null) return
    dispatch({ tipo: 'REMOVER_ULTIMA_RESPOSTA' })
    transmitir((signal) =>
      enviarMensagemAssistente({ mensagem: pergunta, arquivoBase64: null, mimeType: null }, signal),
    )
  }, [dispatch, transmitir])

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
    [dispatch, transmitir],
  )

  const retomarTarefa = useCallback(() => agirNaTarefa(retomarTarefaNoServidor), [agirNaTarefa])
  const descartarTarefa = useCallback(() => agirNaTarefa(descartarTarefaNoServidor), [agirNaTarefa])

  return { enviar, gerarDeNovo, retomarTarefa, descartarTarefa, cancelar }
}
