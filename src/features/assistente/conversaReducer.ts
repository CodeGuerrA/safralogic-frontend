import type { AcaoPendente, Escolha, EstadoFerramenta, TarefaEmEspera } from '@/api/assistente'
import type { AcaoNaMensagem, EstadoConversa, MensagemChat } from './tipos'

export type AcaoConversa =
  | { tipo: 'ENVIAR_USUARIO'; mensagem: MensagemChat }
  | { tipo: 'INICIAR_RESPOSTA'; id: string }
  | { tipo: 'ACRESCENTAR_TEXTO'; id: string; texto: string }
  | {
      tipo: 'FERRAMENTA'
      id: string
      nome: string
      estado: EstadoFerramenta
      rotulo?: string
      carregando?: string
      icone?: string
    }
  | { tipo: 'ACAO_PENDENTE'; id: string; acao: AcaoPendente }
  | { tipo: 'ESCOLHAS'; id: string; itens: Escolha[] }
  | { tipo: 'TAREFA_EM_ESPERA'; id: string; tarefa: TarefaEmEspera }
  | { tipo: 'TAREFA_ENCERRADA' }
  | {
      tipo: 'ATUALIZAR_ACAO'
      idAcao: string
      mudanca: Partial<Pick<AcaoNaMensagem, 'situacao' | 'mensagem' | 'linkSalvo' | 'idDesfazer' | 'falhaDesfazer'>>
    }
  | { tipo: 'FINALIZAR'; id: string }
  | { tipo: 'INTERROMPER'; id: string }
  | { tipo: 'FALHAR'; id: string; erro: string }
  | { tipo: 'ABRIR' }
  | { tipo: 'FECHAR' }
  | { tipo: 'TROCAR_USUARIO' }
  | { tipo: 'CARREGAR_HISTORICO'; mensagens: MensagemChat[] }
  | { tipo: 'LIMPAR' }

export const ESTADO_INICIAL_CONVERSA: EstadoConversa = {
  mensagens: [],
  enviando: false,
  aberto: false,
  naoLidas: 0,
}

function cartaoAguardando(pendente: AcaoPendente): AcaoNaMensagem {
  return { ...pendente, situacao: 'aguardando', mensagem: null, linkSalvo: null, idDesfazer: null }
}

function atualizarMensagem(
  mensagens: MensagemChat[],
  id: string,
  atualizar: (m: MensagemChat) => MensagemChat,
): MensagemChat[] {
  return mensagens.map((m) => (m.id === id ? atualizar(m) : m))
}

/**
 * Reducer puro, sem React — é o que sustenta o teste sem precisar montar
 * componente nenhum.
 */
export function conversaReducer(estado: EstadoConversa, acao: AcaoConversa): EstadoConversa {
  switch (acao.tipo) {
    case 'ENVIAR_USUARIO':
      return { ...estado, mensagens: [...estado.mensagens, acao.mensagem] }

    case 'INICIAR_RESPOSTA': {
      const vazia: MensagemChat = {
        id: acao.id,
        papel: 'assistente',
        texto: '',
        ferramentas: [],
        anexo: null,
        interrompida: false,
        erro: null,
        criadaEm: Date.now(),
      }
      return { ...estado, enviando: true, mensagens: [...estado.mensagens, vazia] }
    }

    case 'ACRESCENTAR_TEXTO':
      return {
        ...estado,
        mensagens: atualizarMensagem(estado.mensagens, acao.id, (m) => ({
          ...m,
          texto: m.texto + acao.texto,
        })),
      }

    case 'FERRAMENTA':
      return {
        ...estado,
        mensagens: atualizarMensagem(estado.mensagens, acao.id, (m) => {
          /*
           * Fecha pela ÚLTIMA entrada "executando" daquele nome, não a
           * primeira: o modelo chama a mesma ferramenta duas vezes na mesma
           * resposta com frequência (ex.: listFields duas vezes). Com a
           * primeira o card errado fica girando pra sempre.
           */
          if (acao.estado !== 'executando') {
            const indice = m.ferramentas.findLastIndex(
              (f) => f.nome === acao.nome && f.estado === 'executando',
            )
            if (indice >= 0) {
              const ferramentas = m.ferramentas.slice()
              const aberta = m.ferramentas[indice]
              // O fechamento usa o texto do próprio evento; se faltar, fica o da abertura.
              ferramentas[indice] = {
                nome: acao.nome,
                estado: acao.estado,
                rotulo: acao.rotulo ?? aberta?.rotulo,
                carregando: acao.carregando ?? aberta?.carregando,
                icone: acao.icone ?? aberta?.icone,
              }
              return { ...m, ferramentas }
            }
          }
          return {
            ...m,
            ferramentas: [
              ...m.ferramentas,
              { nome: acao.nome, estado: acao.estado, rotulo: acao.rotulo, carregando: acao.carregando, icone: acao.icone },
            ],
          }
        }),
      }

    case 'ACAO_PENDENTE': {
      const nova = cartaoAguardando(acao.acao)
      /*
       * O backend guarda uma proposta por pessoa: a nova troca a anterior.
       * O cartão antigo ainda "aguardando" vira substituído, senão o
       * Confirmar dele cai num 404 sem a pessoa entender por quê.
       */
      const mensagens = estado.mensagens.map((m) => {
        if (m.acao?.situacao === 'aguardando') {
          return { ...m, acao: { ...m.acao, situacao: 'substituida' as const } }
        }
        // O desfazer aberto também cai junto: sem isso o botão levaria a um 404.
        if (m.acao?.idDesfazer) return { ...m, acao: { ...m.acao, idDesfazer: null } }
        return m
      })
      return {
        ...estado,
        mensagens: atualizarMensagem(mensagens, acao.id, (m) => ({ ...m, acao: nova })),
      }
    }

    case 'ESCOLHAS':
      return {
        ...estado,
        mensagens: atualizarMensagem(estado.mensagens, acao.id, (m) => ({ ...m, escolhas: acao.itens })),
      }

    case 'TAREFA_EM_ESPERA':
      // Só a última resposta mostra o cartão: o servidor guarda uma tarefa por pessoa.
      return {
        ...estado,
        mensagens: estado.mensagens.map((m) =>
          m.id === acao.id
            ? { ...m, tarefaEmEspera: acao.tarefa }
            : m.tarefaEmEspera
              ? { ...m, tarefaEmEspera: null }
              : m,
        ),
      }

    case 'TAREFA_ENCERRADA':
      return {
        ...estado,
        mensagens: estado.mensagens.map((m) => (m.tarefaEmEspera ? { ...m, tarefaEmEspera: null } : m)),
      }

    case 'ATUALIZAR_ACAO':
      return {
        ...estado,
        mensagens: estado.mensagens.map((m) =>
          m.acao?.id === acao.idAcao ? { ...m, acao: { ...m.acao, ...acao.mudanca } } : m,
        ),
      }

    case 'FINALIZAR':
      return {
        ...estado,
        enviando: false,
        naoLidas: estado.aberto ? estado.naoLidas : estado.naoLidas + 1,
      }

    case 'INTERROMPER':
      return {
        ...estado,
        enviando: false,
        mensagens: atualizarMensagem(estado.mensagens, acao.id, (m) => ({
          ...m,
          interrompida: true,
        })),
      }

    case 'FALHAR':
      return {
        ...estado,
        enviando: false,
        mensagens: atualizarMensagem(estado.mensagens, acao.id, (m) => ({
          ...m,
          erro: acao.erro,
        })),
      }

    case 'ABRIR':
      return { ...estado, aberto: true, naoLidas: 0 }

    case 'FECHAR':
      return { ...estado, aberto: false }

    case 'TROCAR_USUARIO':
      return { ...ESTADO_INICIAL_CONVERSA }

    case 'CARREGAR_HISTORICO':
      return { ...estado, mensagens: acao.mensagens }

    case 'LIMPAR':
      return { ...estado, mensagens: [] }
  }
}
