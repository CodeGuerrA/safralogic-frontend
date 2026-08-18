import { useContext } from 'react'
import { AssistenteAcoesContext } from './assistente-context'

export function useAcoesAssistente() {
  const contexto = useContext(AssistenteAcoesContext)
  if (!contexto) {
    throw new Error('useAcoesAssistente precisa estar dentro de <AssistenteProvider>')
  }
  return contexto
}
