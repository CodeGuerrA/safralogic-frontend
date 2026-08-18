import type { EstadoFerramenta } from '@/api/assistente'

export type PapelMensagem = 'usuario' | 'assistente'

export interface FerramentaUsada {
  nome: string
  estado: EstadoFerramenta
}

export interface AnexoMensagem {
  nome: string
}

export interface MensagemChat {
  id: string
  papel: PapelMensagem
  texto: string
  ferramentas: FerramentaUsada[]
  anexo: AnexoMensagem | null
  interrompida: boolean
  erro: string | null
  criadaEm: number
}

export interface EstadoConversa {
  mensagens: MensagemChat[]
  enviando: boolean
  aberto: boolean
  naoLidas: number
}
