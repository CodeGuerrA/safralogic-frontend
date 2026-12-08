import type { AcaoPendente, Escolha, EstadoFerramenta, SituacaoResposta, TarefaEmEspera } from '@/api/assistente'

// Reexportado: quem consome FerramentaUsada precisa do tipo do campo `estado`.
export type { EstadoFerramenta } from '@/api/assistente'

export type PapelMensagem = 'usuario' | 'assistente'

export interface FerramentaUsada {
  nome: string
  estado: EstadoFerramenta
  /** Nome em português, texto de carregamento e chave do ícone: vêm do servidor. */
  rotulo?: string
  carregando?: string
  icone?: string
}

/**
 * Ciclo do cartão: aguardando o clique, enviando a decisão, e o desfecho.
 * `substituida` é quando o assistente propõe outra coisa antes do clique — o
 * backend guarda uma proposta por pessoa, então a anterior deixa de valer.
 */
export type SituacaoAcao = 'aguardando' | 'enviando' | 'substituida' | SituacaoResposta

export interface AcaoNaMensagem extends AcaoPendente {
  situacao: SituacaoAcao
  /** Texto do servidor sobre o desfecho (salvo, motivo da falha). */
  mensagem: string | null
  /** Para onde o "Abrir" leva depois de salvo. */
  linkSalvo: string | null
  idDesfazer: string | null
  /**
   * Por que o desfazer não aconteceu. Fica à parte de `mensagem` porque o registro
   * continua salvo e a frase do salvo segue valendo. Opcional: o histórico antigo não tem.
   */
  falhaDesfazer?: string | null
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
  /** Opcionais: o histórico salvo antes desta versão não tem os campos. */
  acao?: AcaoNaMensagem | null
  escolhas?: Escolha[]
  /** Só em memória: pode ter CPF/CNPJ, então o histórico salvo nunca leva isto. */
  tarefaEmEspera?: TarefaEmEspera | null
}

export interface EstadoConversa {
  mensagens: MensagemChat[]
  enviando: boolean
  aberto: boolean
  naoLidas: number
}
