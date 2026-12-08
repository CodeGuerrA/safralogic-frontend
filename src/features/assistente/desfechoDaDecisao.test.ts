import { describe, expect, it } from 'vitest'
import type { RespostaAcao } from '@/api/assistente'
import { desfechoDaDecisao } from './desfechoDaDecisao'
import type { AcaoNaMensagem } from './tipos'

const acao: AcaoNaMensagem = {
  id: 'a1',
  tipo: 'editar',
  resumo: [],
  link: null,
  venceEm: '2099-01-01T00:00:00Z',
  entradaExigida: null,
  situacao: 'enviando',
  mensagem: null,
  linkSalvo: '/fazendas/12',
  idDesfazer: 'u1',
}

function resposta(parcial: Partial<RespostaAcao>): RespostaAcao {
  return { situacao: 'salva', mensagem: 'ok', link: null, idDesfazer: null, ...parcial }
}

describe('desfechoDaDecisao', () => {
  it('confirmar salvo guarda o link e o id do desfazer', () => {
    expect(desfechoDaDecisao(acao, 'confirmar', resposta({ link: '/fazendas/99', idDesfazer: 'u2' }))).toEqual({
      situacao: 'salva',
      mensagem: 'ok',
      linkSalvo: '/fazendas/99',
      idDesfazer: 'u2',
      falhaDesfazer: null,
    })
  })

  it('confirmar que falhou vira Não salvou com o motivo', () => {
    expect(desfechoDaDecisao(acao, 'confirmar', resposta({ situacao: 'falhou', mensagem: 'Cidade inexistente.' }))).toMatchObject({
      situacao: 'falhou',
      mensagem: 'Cidade inexistente.',
      idDesfazer: null,
    })
  })

  it('desfazer que falhou mantém Salvo e a frase do salvo, põe o motivo à parte e tira o botão Desfazer', () => {
    const motivo = 'O registro mudou depois da alteração; o desfazer foi cancelado.'
    expect(desfechoDaDecisao(acao, 'desfazer', resposta({ situacao: 'falhou', mensagem: motivo }))).toEqual({
      situacao: 'salva',
      falhaDesfazer: motivo,
      idDesfazer: null,
    })
  })

  it('desfazer vencido (404) mantém Salvo, diz que o prazo acabou e tira o botão', () => {
    expect(desfechoDaDecisao(acao, 'desfazer', resposta({ situacao: 'vencida', mensagem: 'venceu' }))).toEqual({
      situacao: 'salva',
      falhaDesfazer: 'O prazo para desfazer acabou. A alteração continua salva.',
      idDesfazer: null,
    })
  })

  it('desfazer que deu certo vira Desfeito com a frase do servidor', () => {
    expect(
      desfechoDaDecisao(acao, 'desfazer', resposta({ situacao: 'desfeita', mensagem: 'Operação voltou para 13/11/2026 às 07:00.' })),
    ).toMatchObject({
      situacao: 'desfeita',
      mensagem: 'Operação voltou para 13/11/2026 às 07:00.',
      falhaDesfazer: null,
      idDesfazer: null,
    })
  })
})
