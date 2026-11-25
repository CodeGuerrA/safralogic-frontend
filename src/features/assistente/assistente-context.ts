import { createContext } from 'react'
import type { DecisaoAcao } from '@/api/assistente'
import type { AcaoNaMensagem, EstadoConversa } from './tipos'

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
  /** Pede de novo a última pergunta; a resposta anterior sai e a nova vem no lugar. Sem pergunta reenviável (anexo), não faz nada. */
  gerarDeNovo: () => void
  /** Volta à coleta que ficou em espera: a resposta chega como uma mensagem nova do assistente. */
  retomarTarefa: () => void
  /** Abandona a coleta que ficou em espera. */
  descartarTarefa: () => void
  cancelar: () => void
  /** Confirmar, Descartar ou Desfazer a proposta do cartão. */
  decidir: (acao: AcaoNaMensagem, decisao: DecisaoAcao) => Promise<void>
  abrir: () => void
  fechar: () => void
  limpar: () => void
}

export const AssistenteAcoesContext = createContext<AssistenteAcoes | null>(null)

/**
 * Marca os botões que abrem o assistente: um no menu verde (computador) e outro no
 * cabeçalho (celular). Só um aparece por vez; a janela devolve o foco ao que está à vista.
 */
export const ATRIBUTO_BOTAO_ASSISTENTE = 'data-botao-assistente'

export function focarBotaoAssistente() {
  const botoes = document.querySelectorAll<HTMLElement>(`[${ATRIBUTO_BOTAO_ASSISTENTE}]`)
  const visivel = Array.from(botoes).find((botao) => botao.checkVisibility?.() ?? true)
  visivel?.focus()
}
