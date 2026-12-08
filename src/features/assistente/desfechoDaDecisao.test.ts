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
    })
  })

  it('confirmar que falhou vira Não salvou com o motivo', () => {
    expect(desfechoDaDecisao(acao, 'confirmar', resposta({ situacao: 'falhou', mensagem: 'Cidade inexistente.' }))).toMatchObject({
      situacao: 'falhou',
      mensagem: 'Cidade inexistente.',
      idDesfazer: null,
    })
  })

  it('desfazer que falhou mantém o cartão Salvo, mostra o motivo e tira o botão Desfazer', () => {
    const motivo = 'O registro mudou depois da alteração; o desfazer foi cancelado.'
    expect(desfechoDaDecisao(acao, 'desfazer', resposta({ situacao: 'falhou', mensagem: motivo }))).toEqual({
      situacao: 'salva',
      mensagem: motivo,
      idDesfazer: null,
    })
  })

  it('desfazer vencido (404) também mantém Salvo, sem o botão', () => {
    expect(desfechoDaDecisao(acao, 'desfazer', resposta({ situacao: 'vencida', mensagem: 'venceu' }))).toMatchObject({
      situacao: 'salva',
      idDesfazer: null,
    })
  })

  it('desfazer que deu certo vira Desfeito', () => {
    expect(desfechoDaDecisao(acao, 'desfazer', resposta({ situacao: 'desfeita', mensagem: 'Desfeito.' }))).toMatchObject({
      situacao: 'desfeita',
      idDesfazer: null,
    })
  })
})
