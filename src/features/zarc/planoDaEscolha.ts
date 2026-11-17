import type { AvaliacaoZarc } from '@/api/tipos'

/** O que a pessoa escolheu, devolvido por `aoMudar` para quem grava (o diálogo que a chamou). */
export interface EscolhaDoPlantio {
  readonly codigoDoCiclo: number | null
  /** ISO (AAAA-MM-DD); vazio enquanto a data não é uma data completa. */
  readonly data: string
  readonly avaliacao: AvaliacaoZarc | undefined
  readonly confirmouForaDaJanela: boolean
}

/** O plano gravável: o grupo da cultivar e a data prevista, ambos completos. */
export interface PlanoParaGravar {
  readonly cultivarCycleCode: number
  readonly plannedPlantingDate: string
}

/** A frase da recusa por falta de confirmação: uma fonte só, para todo diálogo que grava o plano. */
export const MENSAGEM_DA_CONFIRMACAO =
  'A data está fora da janela do ZARC. Marque que entendeu a consequência ou escolha outra data.'

/** O que falta para a escolha virar um plano gravável. */
export type FaltaDoPlano = 'grupo' | 'data' | 'confirmacao'

export type DecisaoDoPlano =
  { readonly plano: PlanoParaGravar | null } | { readonly falta: FaltaDoPlano }

/**
 * O plano que a escolha produz: grupo e data completos; nada escolhido é "sem plano". A falta vem
 * como código, e cada diálogo a escreve com as suas palavras.
 */
export function planoDaEscolha(escolha: EscolhaDoPlantio | null): DecisaoDoPlano {
  if (!escolha) return { plano: null }
  if (escolha.codigoDoCiclo === null) {
    return escolha.data ? { falta: 'grupo' } : { plano: null }
  }
  if (!escolha.data) return { falta: 'data' }
  if (escolha.avaliacao?.status === 'OUT_OF_WINDOW' && !escolha.confirmouForaDaJanela) {
    return { falta: 'confirmacao' }
  }
  return {
    plano: {
      cultivarCycleCode: escolha.codigoDoCiclo,
      plannedPlantingDate: escolha.data,
    },
  }
}
