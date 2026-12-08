import { afterEach, describe, expect, it } from 'vitest'
import type { AcaoPendente } from '@/api/assistente'
import { conversaReducer, ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { carregarHistorico, salvarHistorico } from './historico'
import type { EstadoConversa, MensagemChat } from './tipos'

function proposta(id: string, venceEm = '2026-11-16T15:10:00Z'): AcaoPendente {
  return { id, tipo: 'editar', resumo: ['Nome: Fazenda Boa Vista'], link: null, venceEm, entradaExigida: null }
}

function resposta(id: string): MensagemChat {
  return {
    id,
    papel: 'assistente',
    texto: '',
    ferramentas: [],
    anexo: null,
    interrompida: false,
    erro: null,
    criadaEm: 0,
  }
}

function comRespostas(...ids: string[]): EstadoConversa {
  return { ...ESTADO_INICIAL_CONVERSA, mensagens: ids.map(resposta) }
}

describe('cartão de proposta na conversa', () => {
  afterEach(() => localStorage.clear())

  it('nasce aguardando o clique, sem nada gravado', () => {
    const estado = conversaReducer(comRespostas('r1'), {
      tipo: 'ACAO_PENDENTE',
      id: 'r1',
      acao: proposta('a1'),
    })
    expect(estado.mensagens[0]?.acao).toMatchObject({ id: 'a1', situacao: 'aguardando', idDesfazer: null })
  })

  it('proposta nova marca a anterior ainda aberta como substituída', () => {
    let estado = conversaReducer(comRespostas('r1', 'r2'), { tipo: 'ACAO_PENDENTE', id: 'r1', acao: proposta('a1') })
    estado = conversaReducer(estado, { tipo: 'ACAO_PENDENTE', id: 'r2', acao: proposta('a2') })
    expect(estado.mensagens.map((m) => m.acao?.situacao)).toEqual(['substituida', 'aguardando'])
  })

  it('não mexe em proposta já resolvida quando chega outra', () => {
    let estado = conversaReducer(comRespostas('r1', 'r2'), { tipo: 'ACAO_PENDENTE', id: 'r1', acao: proposta('a1') })
    estado = conversaReducer(estado, { tipo: 'ATUALIZAR_ACAO', idAcao: 'a1', mudanca: { situacao: 'salva' } })
    estado = conversaReducer(estado, { tipo: 'ACAO_PENDENTE', id: 'r2', acao: proposta('a2') })
    expect(estado.mensagens[0]?.acao?.situacao).toBe('salva')
  })

  it('proposta nova tira o Desfazer ainda aberto do cartão salvo, que o backend também descartou', () => {
    let estado = conversaReducer(comRespostas('r1', 'r2'), { tipo: 'ACAO_PENDENTE', id: 'r1', acao: proposta('a1') })
    estado = conversaReducer(estado, {
      tipo: 'ATUALIZAR_ACAO',
      idAcao: 'a1',
      mudanca: { situacao: 'salva', mensagem: 'Salvo.', idDesfazer: 'u1' },
    })
    estado = conversaReducer(estado, { tipo: 'ACAO_PENDENTE', id: 'r2', acao: proposta('a2') })
    expect(estado.mensagens[0]?.acao).toMatchObject({ situacao: 'salva', mensagem: 'Salvo.', idDesfazer: null })
  })

  it('o desfecho fica no mesmo cartão, achado pelo id da proposta', () => {
    let estado = conversaReducer(comRespostas('r1'), { tipo: 'ACAO_PENDENTE', id: 'r1', acao: proposta('a1') })
    estado = conversaReducer(estado, {
      tipo: 'ATUALIZAR_ACAO',
      idAcao: 'a1',
      mudanca: { situacao: 'salva', mensagem: 'Fazenda atualizada.', idDesfazer: 'u1' },
    })
    expect(estado.mensagens[0]?.acao).toMatchObject({
      situacao: 'salva',
      mensagem: 'Fazenda atualizada.',
      idDesfazer: 'u1',
      resumo: ['Nome: Fazenda Boa Vista'],
    })
  })

  it('guarda as escolhas na resposta', () => {
    const estado = conversaReducer(comRespostas('r1'), {
      tipo: 'ESCOLHAS',
      id: 'r1',
      itens: [{ rotulo: 'Talhão 1', valor: 't1', detalhe: null }],
    })
    expect(estado.mensagens[0]?.escolhas).toEqual([{ rotulo: 'Talhão 1', valor: 't1', detalhe: null }])
  })
})

describe('cartão de proposta ao recarregar o histórico', () => {
  afterEach(() => localStorage.clear())
  const agora = Date.parse('2026-11-16T15:00:00Z')

  function salvarCom(situacao: NonNullable<MensagemChat['acao']>['situacao'], venceEm: string) {
    const m = resposta('r1')
    m.acao = { ...proposta('a1', venceEm), situacao, mensagem: null, linkSalvo: null, idDesfazer: null }
    salvarHistorico('u', [m])
  }

  it('mantém aguardando enquanto não venceu', () => {
    salvarCom('aguardando', '2026-11-16T15:05:00Z')
    expect(carregarHistorico('u', agora)[0]?.acao?.situacao).toBe('aguardando')
  })

  it('fecha como vencida a que passou dos 10 minutos', () => {
    salvarCom('aguardando', '2026-11-16T14:59:00Z')
    expect(carregarHistorico('u', agora)[0]?.acao?.situacao).toBe('vencida')
  })

  it('fecha a que estava enviando, porque não se sabe se gravou', () => {
    salvarCom('enviando', '2026-11-16T15:05:00Z')
    expect(carregarHistorico('u', agora)[0]?.acao?.situacao).toBe('vencida')
  })

  it('lê histórico antigo, sem os campos novos', () => {
    salvarHistorico('u', [resposta('r1')])
    expect(carregarHistorico('u', agora)[0]?.acao).toBeUndefined()
  })
})
