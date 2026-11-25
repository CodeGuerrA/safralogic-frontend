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
export function carregarHistorico(userId: string, agora: number = Date.now()): MensagemChat[] {
  try {
    const bruto = localStorage.getItem(chaveHistorico(userId))
    if (!bruto) return []
    const mensagens: unknown = JSON.parse(bruto)
    return Array.isArray(mensagens) ? encerrarAcoesAbertas(mensagens as MensagemChat[], agora) : []
  } catch {
    return []
  }
}

/**
 * Ao recarregar, cartão que ficou esperando não pode mostrar Confirmar de
 * novo: a proposta mora só na memória do servidor e vence em 10 minutos.
 * "Enviando" também fecha, porque não dá para saber se a gravação chegou —
 * a mensagem de vencida manda pedir de novo, o que é seguro nos dois casos.
 */
function encerrarAcoesAbertas(mensagens: MensagemChat[], agora: number): MensagemChat[] {
  return mensagens.map((m) => {
    const acao = m.acao
    if (!acao) return m
    const aberta = acao.situacao === 'aguardando' || acao.situacao === 'enviando'
    if (!aberta) return m
    if (acao.situacao === 'aguardando' && Date.parse(acao.venceEm) > agora) return m
    return { ...m, acao: { ...acao, situacao: 'vencida' } }
  })
}

export function salvarHistorico(userId: string, mensagens: MensagemChat[]) {
  try {
    // O cartão da tarefa em espera pode ter CPF/CNPJ (LGPD): fica só na memória.
    const semTarefa = mensagens.slice(-LIMITE_MENSAGENS).map(({ tarefaEmEspera: _fora, ...resto }) => resto)
    localStorage.setItem(chaveHistorico(userId), JSON.stringify(semTarefa))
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
