import { useMemo, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { AssistenteAcoesContext, AssistenteEstadoContext } from './assistente-context'
import { useConversa } from './useConversa'
import { useDecidirAcao } from './useDecidirAcao'
import { useEnvioDoAssistente } from './useEnvioDoAssistente'

/** Só a ligação: cada hook cuida de um assunto (a conversa guardada, o que se envia, a decisão do cartão). */
export function AssistenteProvider({ children }: { readonly children: ReactNode }) {
  const { user } = useAuth()
  const { estado, dispatch, abrir, fechar, limpar } = useConversa(user)
  const { enviar, gerarDeNovo, retomarTarefa, descartarTarefa, cancelar } = useEnvioDoAssistente(estado.mensagens, dispatch)
  const decidir = useDecidirAcao(dispatch)

  const acoes = useMemo(
    () => ({ enviar, gerarDeNovo, retomarTarefa, descartarTarefa, cancelar, decidir, abrir, fechar, limpar }),
    [enviar, gerarDeNovo, retomarTarefa, descartarTarefa, cancelar, decidir, abrir, fechar, limpar],
  )

  return (
    <AssistenteAcoesContext.Provider value={acoes}>
      <AssistenteEstadoContext.Provider value={estado}>{children}</AssistenteEstadoContext.Provider>
    </AssistenteAcoesContext.Provider>
  )
}
