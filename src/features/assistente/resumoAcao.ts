import type { TipoAcao } from '@/api/assistente'

export interface LinhaResumo {
  rotulo: string
  /** Valor atual, ou o novo valor quando a linha traz "antes → depois". */
  valor: string
  /** Valor anterior, só em linha de alteração. */
  antes: string | null
}

const SEPARADOR_ALTERACAO = ' → '

/**
 * O backend manda cada linha como "Campo: valor" ou "Campo: antes → depois".
 * Linha sem rótulo ("Ana, 12/11") vira valor sozinho: a tela nunca descarta
 * o que o servidor mandou.
 */
export function interpretarLinhaResumo(linha: string): LinhaResumo {
  const corte = linha.indexOf(': ')
  if (corte <= 0) return { rotulo: '', valor: linha.trim(), antes: null }
  const rotulo = linha.slice(0, corte).trim()
  const resto = linha.slice(corte + 2).trim()
  const seta = resto.indexOf(SEPARADOR_ALTERACAO)
  if (seta < 0) return { rotulo, valor: resto, antes: null }
  return {
    rotulo,
    antes: resto.slice(0, seta).trim() || null,
    valor: resto.slice(seta + SEPARADOR_ALTERACAO.length).trim(),
  }
}

export const TITULO_ACAO: Record<TipoAcao, string> = {
  criar: 'Novo cadastro',
  editar: 'Alteração de cadastro',
  agendar: 'Novo agendamento',
  reagendar: 'Remarcação',
}

/** "14:10" no fuso do navegador; vazio se a data for inválida. */
export function horaDeVencimento(venceEm: string): string {
  const data = new Date(venceEm)
  if (Number.isNaN(data.getTime())) return ''
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}
