import { useCallback, useEffect, useReducer, useRef } from 'react'
import { conversaReducer, ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { carregarAberto, carregarHistorico, limparHistorico, salvarAberto, salvarHistorico } from './historico'

/** O estado da conversa e o que o mantém no navegador: histórico por usuário e janela aberta ou fechada. */
export function useConversa(user: { readonly userId: string } | null) {
  const [estado, dispatch] = useReducer(conversaReducer, undefined, () => ({
    ...ESTADO_INICIAL_CONVERSA,
    mensagens: user ? carregarHistorico(user.userId) : [],
    aberto: carregarAberto(),
  }))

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
   * token — ver o throttle de streaming em `useTransmitirResposta` pra mais contexto.
   */
  useEffect(() => {
    if (!user || estado.enviando) return
    salvarHistorico(user.userId, estado.mensagens)
  }, [user, estado.mensagens, estado.enviando])

  useEffect(() => {
    salvarAberto(estado.aberto)
  }, [estado.aberto])

  const abrir = useCallback(() => dispatch({ tipo: 'ABRIR' }), [])
  const fechar = useCallback(() => dispatch({ tipo: 'FECHAR' }), [])
  const limpar = useCallback(() => {
    dispatch({ tipo: 'LIMPAR' })
    if (user) limparHistorico(user.userId)
  }, [user])

  return { estado, dispatch, abrir, fechar, limpar }
}
