import { afterEach, describe, expect, it } from 'vitest'
import { carregarAberto, carregarHistorico, limparHistorico, salvarAberto, salvarHistorico } from './historico'
import type { MensagemChat } from './tipos'

function mensagem(id: string): MensagemChat {
  return {
    id,
    papel: 'usuario',
    texto: id,
    ferramentas: [],
    anexo: null,
    interrompida: false,
    erro: null,
    criadaEm: 0,
  }
}

describe('historico do assistente', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('não vaza mensagens entre usuários diferentes', () => {
    salvarHistorico('user-a', [mensagem('a1')])
    salvarHistorico('user-b', [mensagem('b1')])

    expect(carregarHistorico('user-a')).toEqual([mensagem('a1')])
    expect(carregarHistorico('user-b')).toEqual([mensagem('b1')])
  })

  it('retorna lista vazia quando não há histórico salvo', () => {
    expect(carregarHistorico('user-sem-historico')).toEqual([])
  })

  it('corta pras últimas 60 mensagens', () => {
    const mensagens = Array.from({ length: 70 }, (_, i) => mensagem(`m${i}`))
    salvarHistorico('user-a', mensagens)

    const salvo = carregarHistorico('user-a')
    expect(salvo).toHaveLength(60)
    expect(salvo[0]).toEqual(mensagem('m10'))
    expect(salvo.at(-1)).toEqual(mensagem('m69'))
  })

  it('limparHistorico remove só o do usuário indicado', () => {
    salvarHistorico('user-a', [mensagem('a1')])
    salvarHistorico('user-b', [mensagem('b1')])

    limparHistorico('user-a')

    expect(carregarHistorico('user-a')).toEqual([])
    expect(carregarHistorico('user-b')).toEqual([mensagem('b1')])
  })

  it('ignora JSON corrompido em vez de quebrar', () => {
    localStorage.setItem('safraLogic_assistente:user-a', '{corrompido')
    expect(carregarHistorico('user-a')).toEqual([])
  })

  it('aberto/fechado persiste e limpa a chave quando fechado', () => {
    expect(carregarAberto()).toBe(false)
    salvarAberto(true)
    expect(carregarAberto()).toBe(true)
    salvarAberto(false)
    expect(carregarAberto()).toBe(false)
  })

  it('não salva a tarefa em espera: o cartão pode ter CPF e não vai para o localStorage', () => {
    const tarefa = { titulo: 'Cadastro', informado: [{ rotulo: 'CPF', valor: '123.456.789-09' }], faltam: ['Nome'] }
    salvarHistorico('user-a', [{ ...mensagem('a1'), tarefaEmEspera: tarefa }])

    const bruto = localStorage.getItem('safraLogic_assistente:user-a') ?? ''
    expect(bruto).not.toContain('123.456.789-09')
    expect(bruto).not.toContain('tarefaEmEspera')
    expect(carregarHistorico('user-a')[0]?.tarefaEmEspera).toBeUndefined()
  })

  it('carrega o histórico antigo, salvo sem o campo da tarefa em espera', () => {
    localStorage.setItem('safraLogic_assistente:user-a', JSON.stringify([mensagem('a1')]))
    expect(carregarHistorico('user-a')).toEqual([mensagem('a1')])
  })
})
