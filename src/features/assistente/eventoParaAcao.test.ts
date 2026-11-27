import { describe, expect, it } from 'vitest'
import { eventoParaAcao } from './eventoParaAcao'

describe('eventoParaAcao', () => {
  it('ferramenta vira a ação FERRAMENTA da resposta', () => {
    expect(eventoParaAcao({ tipo: 'ferramenta', nome: 'listFields', estado: 'concluida' }, 'r1')).toEqual({
      tipo: 'FERRAMENTA',
      id: 'r1',
      nome: 'listFields',
      estado: 'concluida',
    })
  })

  it('ferramenta leva o nome em português do evento para a ação', () => {
    expect(
      eventoParaAcao(
        { tipo: 'ferramenta', nome: 'updateFarm', estado: 'executando', rotulo: 'Edição de fazenda', carregando: 'Preparando…', icone: 'pencil' },
        'r1',
      ),
    ).toEqual({
      tipo: 'FERRAMENTA',
      id: 'r1',
      nome: 'updateFarm',
      estado: 'executando',
      rotulo: 'Edição de fazenda',
      carregando: 'Preparando…',
      icone: 'pencil',
    })
  })

  it('escolhas viram a ação ESCOLHAS com os itens', () => {
    const itens = [{ rotulo: 'Soja', valor: 'soja', detalhe: null }]
    expect(eventoParaAcao({ tipo: 'escolhas', itens }, 'r1')).toEqual({ tipo: 'ESCOLHAS', id: 'r1', itens })
  })

  it('tarefa em espera vira a ação TAREFA_EM_ESPERA com a tarefa', () => {
    const tarefa = { titulo: 'cadastro de fazenda', informado: [], faltam: ['Área'] }
    expect(eventoParaAcao({ tipo: 'tarefa_em_espera', tarefa }, 'r1')).toEqual({
      tipo: 'TAREFA_EM_ESPERA',
      id: 'r1',
      tarefa,
    })
  })
})
