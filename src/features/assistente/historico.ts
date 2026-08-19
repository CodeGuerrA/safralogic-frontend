import type { MensagemChat } from './tipos'

const PREFIXO_CHAVE_HISTORICO = 'safraLogic_assistente'
const CHAVE_ABERTO = 'safraLogic_assistente_aberto'
const LIMITE_MENSAGENS = 60

function chaveHistorico(userId: string) {
  return `${PREFIXO_CHAVE_HISTORICO}:${userId}`
}

/**
 * Escopado por `sub` do JWT — corrige o vazamento de histórico entre contas
 * do legado (a chave de lá não era escopada por usuário, só o token era).
 */
export function carregarHistorico(userId: string): MensagemChat[] {
  try {
    const bruto = localStorage.getItem(chaveHistorico(userId))
    if (!bruto) return []
    const mensagens: unknown = JSON.parse(bruto)
    return Array.isArray(mensagens) ? (mensagens as MensagemChat[]) : []
  } catch {
    return []
  }
}

export function salvarHistorico(userId: string, mensagens: MensagemChat[]) {
  try {
    localStorage.setItem(chaveHistorico(userId), JSON.stringify(mensagens.slice(-LIMITE_MENSAGENS)))
  } catch {
    // localStorage cheio ou indisponível — ignora silenciosamente, mesmo comportamento do legado
  }
}

export function limparHistorico(userId: string) {
  try {
    localStorage.removeItem(chaveHistorico(userId))
  } catch {
    // ignora
  }
}

export function carregarAberto(): boolean {
  try {
    return localStorage.getItem(CHAVE_ABERTO) === '1'
  } catch {
    return false
  }
}

export function salvarAberto(aberto: boolean) {
  try {
    if (aberto) localStorage.setItem(CHAVE_ABERTO, '1')
    else localStorage.removeItem(CHAVE_ABERTO)
  } catch {
    // ignora
  }
}
