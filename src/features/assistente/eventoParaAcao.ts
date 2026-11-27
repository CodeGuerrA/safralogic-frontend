import type { EventoAssistente } from './data/assistente'
import type { AcaoConversa } from './conversaReducer'

type EventoDeCartao = Exclude<EventoAssistente, { tipo: 'delta' }>

type TraducaoDoEvento = { [T in EventoDeCartao['tipo']]: (evento: Extract<EventoAssistente, { tipo: T }>, id: string) => AcaoConversa }

/**
 * Cada evento do stream que não é texto vira uma ação do reducer. Evento novo entra aqui,
 * sem mexer no laço que consome o stream (o texto fica de fora: ele passa pelo buffer de 60 ms).
 */
const TRADUCAO: TraducaoDoEvento = {
  ferramenta: (evento, id) => ({
    tipo: 'FERRAMENTA',
    id,
    nome: evento.nome,
    estado: evento.estado,
    rotulo: evento.rotulo,
    carregando: evento.carregando,
    icone: evento.icone,
  }),
  acao_pendente: (evento, id) => ({ tipo: 'ACAO_PENDENTE', id, acao: evento.acao }),
  tarefa_em_espera: (evento, id) => ({ tipo: 'TAREFA_EM_ESPERA', id, tarefa: evento.tarefa }),
  escolhas: (evento, id) => ({ tipo: 'ESCOLHAS', id, itens: evento.itens }),
}

export function eventoParaAcao(evento: EventoDeCartao, idResposta: string): AcaoConversa {
  // O compilador não cruza o tipo do evento com a entrada do mapa; o mapa acima já garante o par.
  const traduzir = TRADUCAO[evento.tipo] as (evento: EventoDeCartao, id: string) => AcaoConversa
  return traduzir(evento, idResposta)
}
