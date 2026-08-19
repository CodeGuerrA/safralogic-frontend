import { describe, expect, it } from 'vitest'
import { agruparFerramentas } from './agruparFerramentas'
import type { FerramentaUsada } from './tipos'

describe('agruparFerramentas', () => {
  it('junta repeticoes da mesma ferramenta num cartao so', () => {
    // O especialista de manejo dispara varias buscas internas na base da
    // Embrapa numa mesma resposta -- sem agrupar, a conversa vira uma pilha
    // de cartoes "Base Embrapa" identicos.
    const usadas: FerramentaUsada[] = [
      { nome: 'consultarEspecialistaManejo', estado: 'executando' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
    ]

    expect(agruparFerramentas(usadas)).toEqual([
      { nome: 'consultarEspecialistaManejo', estado: 'executando' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
    ])
  })

  it('preserva a ordem da primeira aparicao de cada ferramenta', () => {
    const usadas: FerramentaUsada[] = [
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
      { nome: 'consultarLegislacaoAgrofit', estado: 'concluida' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
    ]

    expect(agruparFerramentas(usadas).map((f) => f.nome)).toEqual([
      'searchAgroKnowledge',
      'consultarLegislacaoAgrofit',
    ])
  })

  it('mantem o cartao girando enquanto qualquer chamada ainda executa', () => {
    const usadas: FerramentaUsada[] = [
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
      { nome: 'searchAgroKnowledge', estado: 'executando' },
    ]

    expect(agruparFerramentas(usadas)).toEqual([
      { nome: 'searchAgroKnowledge', estado: 'executando' },
    ])
  })

  it('uma falha no meio nao some ao agrupar', () => {
    // Esconder o erro atras de varios sucessos daria a impressao de que a
    // consulta foi inteira -- a falha e justamente o que o usuario precisa ver.
    const usadas: FerramentaUsada[] = [
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
      { nome: 'searchAgroKnowledge', estado: 'erro' },
      { nome: 'searchAgroKnowledge', estado: 'concluida' },
    ]

    expect(agruparFerramentas(usadas)).toEqual([
      { nome: 'searchAgroKnowledge', estado: 'erro' },
    ])
  })

  it('lista vazia continua vazia', () => {
    expect(agruparFerramentas([])).toEqual([])
  })
})
