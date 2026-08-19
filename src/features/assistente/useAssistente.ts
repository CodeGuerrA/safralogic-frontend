import { useContext } from 'react'
import { AssistenteEstadoContext } from './assistente-context'

export function useAssistente() {
  const contexto = useContext(AssistenteEstadoContext)
  if (!contexto) {
    throw new Error('useAssistente precisa estar dentro de <AssistenteProvider>')
  }
  return contexto
}
