import { describe, expect, it } from 'vitest'
import { escolhaPeloNumero } from './escolhaPeloNumero'
import type { MensagemChat } from './tipos'

function msg(papel: MensagemChat['papel'], extra: Partial<MensagemChat> = {}): MensagemChat {
  return { id: Math.random().toString(), papel, texto: '', ferramentas: [], anexo: null, interrompida: false, erro: null, criadaEm: 0, ...extra }
}

const ESCOLHAS = [
  { rotulo: 'Talhão 01', valor: 'Liste as operações do "Talhão 01"', detalhe: null },
  { rotulo: 'Talhão 02', valor: 'Liste as operações do "Talhão 02"', detalhe: null },
]
const ABERTA = [msg('usuario', { texto: 'operações' }), msg('assistente', { texto: 'Qual talhão?', escolhas: ESCOLHAS })]

/* A caixa de opções diz "Ou responda com o número": o número digitado vale o clique. */
describe('escolhaPeloNumero', () => {
  it('só o número de uma opção da caixa aberta vira o pedido da opção', () => {
    expect(escolhaPeloNumero(ABERTA, '2')).toBe('Liste as operações do "Talhão 02"')
    expect(escolhaPeloNumero(ABERTA, ' 1. ')).toBe('Liste as operações do "Talhão 01"')
  })

  it('número fora das opções ou texto com mais coisa: nada muda', () => {
    expect(escolhaPeloNumero(ABERTA, '3')).toBeNull()
    expect(escolhaPeloNumero(ABERTA, '0')).toBeNull()
    expect(escolhaPeloNumero(ABERTA, '2 hectares')).toBeNull()
  })

  it('sem caixa aberta (a conversa seguiu): nada muda', () => {
    const seguiu = [...ABERTA, msg('usuario', { texto: 'obrigado' }), msg('assistente', { texto: 'De nada.' })]
    expect(escolhaPeloNumero(seguiu, '1')).toBeNull()
  })
})
