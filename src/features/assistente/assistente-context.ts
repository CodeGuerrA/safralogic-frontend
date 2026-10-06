import { createContext } from 'react'
import type { EstadoConversa } from './tipos'

/**
 * Dois contextos, não um: quem só dispara ação (o FAB, o botão de enviar)
 * assina só `AssistenteAcoesContext`, cujo valor nunca muda — fica imune ao
 * re-render de cada token do streaming, que só afeta quem lê
 * `AssistenteEstadoContext`.
 */
export const AssistenteEstadoContext = createContext<EstadoConversa | null>(null)

export interface AnexoPendente {
  base64: string
  mimeType: string
  nome: string
}

export interface AssistenteAcoes {
  enviar: (texto: string, anexo?: AnexoPendente) => void
  cancelar: () => void
  abrir: () => void
  fechar: () => void
  limpar: () => void
}

export const AssistenteAcoesContext = createContext<AssistenteAcoes | null>(null)

/** O botão do cabeçalho que abre o assistente; a janela devolve o foco a ele. */
export const ID_BOTAO_ASSISTENTE = 'botao-assistente'
