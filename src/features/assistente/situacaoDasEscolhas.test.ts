import { describe, expect, it } from 'vitest'
import { situacaoDasEscolhas } from './situacaoDasEscolhas'
import type { MensagemChat } from './tipos'

function msg(papel: MensagemChat['papel'], extra: Partial<MensagemChat> = {}): MensagemChat {
  return { id: Math.random().toString(), papel, texto: '', ferramentas: [], anexo: null, interrompida: false, erro: null, criadaEm: 0, ...extra }
}

const ESCOLHAS = [{ rotulo: 'Talhão 01', valor: 'Listar as visitas do Talhão 01', detalhe: null }]

describe('situacaoDasEscolhas', () => {
  it('pergunta é a última mensagem: aberta', () => {
    const lista = [msg('usuario', { texto: 'visitas' }), msg('assistente', { texto: 'Qual talhão?', escolhas: ESCOLHAS })]
    expect(situacaoDasEscolhas(lista, 1, false)).toBe('aberta')
  })

  it('depois da escolha, enquanto a resposta chega: enviando', () => {
    const lista = [msg('assistente', { escolhas: ESCOLHAS }), msg('usuario', { texto: 'x' }), msg('assistente')]
    expect(situacaoDasEscolhas(lista, 0, true)).toBe('enviando')
  })

  it('resposta seguinte falhou sem conteúdo: falhou, e as linhas voltam a aceitar toque', () => {
    const lista = [msg('assistente', { escolhas: ESCOLHAS }), msg('usuario', { texto: 'x' }), msg('assistente', { erro: 'Sem conexão.' })]
    expect(situacaoDasEscolhas(lista, 0, false)).toBe('falhou')
  })

  it('resposta seguinte chegou: encerrada', () => {
    const lista = [msg('assistente', { escolhas: ESCOLHAS }), msg('usuario', { texto: 'x' }), msg('assistente', { texto: 'Pronto.' })]
    expect(situacaoDasEscolhas(lista, 0, false)).toBe('encerrada')
  })

  it('resposta com texto e erro no meio (interrompida depois de começar): encerrada', () => {
    const lista = [msg('assistente', { escolhas: ESCOLHAS }), msg('usuario', { texto: 'x' }), msg('assistente', { texto: 'Calcul', erro: 'Caiu.' })]
    expect(situacaoDasEscolhas(lista, 0, false)).toBe('encerrada')
  })

  it('uma pergunta mais nova com escolhas encerra a antiga', () => {
    const lista = [msg('assistente', { escolhas: ESCOLHAS }), msg('usuario'), msg('assistente', { escolhas: ESCOLHAS })]
    expect(situacaoDasEscolhas(lista, 0, false)).toBe('encerrada')
  })
})
