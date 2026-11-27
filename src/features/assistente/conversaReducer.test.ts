import { describe, expect, it } from 'vitest'
import { conversaReducer, ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import type { EstadoConversa, MensagemChat } from './tipos'

function mensagem(over: Partial<MensagemChat> & { id: string }): MensagemChat {
  return {
    papel: 'assistente',
    texto: '',
    ferramentas: [],
    anexo: null,
    interrompida: false,
    erro: null,
    criadaEm: 0,
    ...over,
  }
}

describe('conversaReducer', () => {
  it('acrescenta a mensagem do usuário e inicia a resposta vazia', () => {
    let estado = conversaReducer(
      ESTADO_INICIAL_CONVERSA,
      { tipo: 'ENVIAR_USUARIO', mensagem: mensagem({ id: 'u1', papel: 'usuario', texto: 'oi' }) },
    )
    estado = conversaReducer(estado, { tipo: 'INICIAR_RESPOSTA', id: 'r1' })

    expect(estado.mensagens).toHaveLength(2)
    expect(estado.mensagens[1]).toMatchObject({ id: 'r1', papel: 'assistente', texto: '' })
    expect(estado.enviando).toBe(true)
  })

  it('acumula o texto do delta na mensagem certa', () => {
    let estado: EstadoConversa = {
      ...ESTADO_INICIAL_CONVERSA,
      mensagens: [mensagem({ id: 'r1' })],
    }
    estado = conversaReducer(estado, { tipo: 'ACRESCENTAR_TEXTO', id: 'r1', texto: 'ol' })
    estado = conversaReducer(estado, { tipo: 'ACRESCENTAR_TEXTO', id: 'r1', texto: 'á' })

    expect(estado.mensagens[0]?.texto).toBe('olá')
  })

  it('fecha pelo ÚLTIMO card "executando" da mesma ferramenta, não o primeiro', () => {
    let estado: EstadoConversa = {
      ...ESTADO_INICIAL_CONVERSA,
      mensagens: [mensagem({ id: 'r1' })],
    }
    estado = conversaReducer(estado, {
      tipo: 'FERRAMENTA',
      id: 'r1',
      nome: 'listFields',
      estado: 'executando',
    })
    estado = conversaReducer(estado, {
      tipo: 'FERRAMENTA',
      id: 'r1',
      nome: 'listFields',
      estado: 'executando',
    })
    estado = conversaReducer(estado, {
      tipo: 'FERRAMENTA',
      id: 'r1',
      nome: 'listFields',
      estado: 'concluida',
    })

    const ferramentas = estado.mensagens[0]?.ferramentas
    expect(ferramentas).toEqual([
      { nome: 'listFields', estado: 'executando' },
      { nome: 'listFields', estado: 'concluida' },
    ])
  })

  it('guarda o nome do evento e o fechamento herda o da abertura', () => {
    let estado: EstadoConversa = { ...ESTADO_INICIAL_CONVERSA, mensagens: [mensagem({ id: 'r1' })] }
    estado = conversaReducer(estado, {
      tipo: 'FERRAMENTA',
      id: 'r1',
      nome: 'updateFarm',
      estado: 'executando',
      rotulo: 'Edição de fazenda',
      carregando: 'Preparando a edição da fazenda…',
      icone: 'pencil',
    })
    estado = conversaReducer(estado, { tipo: 'FERRAMENTA', id: 'r1', nome: 'updateFarm', estado: 'concluida' })

    expect(estado.mensagens[0]?.ferramentas).toEqual([
      {
        nome: 'updateFarm',
        estado: 'concluida',
        rotulo: 'Edição de fazenda',
        carregando: 'Preparando a edição da fazenda…',
        icone: 'pencil',
      },
    ])
  })

  it('INTERROMPER preserva o texto parcial e marca a mensagem', () => {
    let estado: EstadoConversa = {
      ...ESTADO_INICIAL_CONVERSA,
      enviando: true,
      mensagens: [mensagem({ id: 'r1', texto: 'parcial...' })],
    }
    estado = conversaReducer(estado, { tipo: 'INTERROMPER', id: 'r1' })

    expect(estado.enviando).toBe(false)
    expect(estado.mensagens[0]).toMatchObject({ texto: 'parcial...', interrompida: true })
  })

  it('FALHAR marca o erro sem apagar o texto', () => {
    let estado: EstadoConversa = {
      ...ESTADO_INICIAL_CONVERSA,
      enviando: true,
      mensagens: [mensagem({ id: 'r1', texto: 'alg' })],
    }
    estado = conversaReducer(estado, { tipo: 'FALHAR', id: 'r1', erro: 'Falhou.' })

    expect(estado.enviando).toBe(false)
    expect(estado.mensagens[0]).toMatchObject({ texto: 'alg', erro: 'Falhou.' })
  })

  it('FINALIZAR soma não lidas só quando fechado', () => {
    const fechado = conversaReducer(
      { ...ESTADO_INICIAL_CONVERSA, aberto: false },
      { tipo: 'FINALIZAR', id: 'r1' },
    )
    expect(fechado.naoLidas).toBe(1)

    const aberto = conversaReducer(
      { ...ESTADO_INICIAL_CONVERSA, aberto: true },
      { tipo: 'FINALIZAR', id: 'r1' },
    )
    expect(aberto.naoLidas).toBe(0)
  })

  it('ABRIR zera as não lidas', () => {
    const estado = conversaReducer(
      { ...ESTADO_INICIAL_CONVERSA, naoLidas: 3 },
      { tipo: 'ABRIR' },
    )
    expect(estado.aberto).toBe(true)
    expect(estado.naoLidas).toBe(0)
  })

  it('TROCAR_USUARIO zera tudo, inclusive mensagens de outra conta', () => {
    const cheio: EstadoConversa = {
      mensagens: [mensagem({ id: 'r1', texto: 'segredo' })],
      enviando: false,
      aberto: true,
      naoLidas: 2,
    }
    expect(conversaReducer(cheio, { tipo: 'TROCAR_USUARIO' })).toEqual(ESTADO_INICIAL_CONVERSA)
  })

  it('LIMPAR esvazia as mensagens sem mexer no resto', () => {
    const estado = conversaReducer(
      { ...ESTADO_INICIAL_CONVERSA, aberto: true, mensagens: [mensagem({ id: 'r1' })] },
      { tipo: 'LIMPAR' },
    )
    expect(estado.mensagens).toEqual([])
    expect(estado.aberto).toBe(true)
  })

  describe('tarefa em espera', () => {
    const tarefa = { titulo: 'Cadastro', informado: [{ rotulo: 'Nome', valor: 'Ana' }], faltam: ['CPF'] }

    it('só a última resposta mostra o cartão da tarefa em espera', () => {
      const base: EstadoConversa = {
        ...ESTADO_INICIAL_CONVERSA,
        mensagens: [mensagem({ id: 'r1', tarefaEmEspera: tarefa }), mensagem({ id: 'r2' })],
      }
      const estado = conversaReducer(base, { tipo: 'TAREFA_EM_ESPERA', id: 'r2', tarefa })
      expect(estado.mensagens[0]?.tarefaEmEspera).toBeNull()
      expect(estado.mensagens[1]?.tarefaEmEspera).toEqual(tarefa)
    })

    it('TAREFA_ENCERRADA tira o cartão de todas as mensagens', () => {
      const base: EstadoConversa = {
        ...ESTADO_INICIAL_CONVERSA,
        mensagens: [mensagem({ id: 'r1', tarefaEmEspera: tarefa }), mensagem({ id: 'r2', tarefaEmEspera: tarefa })],
      }
      const estado = conversaReducer(base, { tipo: 'TAREFA_ENCERRADA' })
      expect(estado.mensagens.every((m) => !m.tarefaEmEspera)).toBe(true)
    })
  })

})
