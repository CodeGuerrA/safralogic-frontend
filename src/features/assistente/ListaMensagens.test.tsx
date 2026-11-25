import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AssistenteAcoesContext, AssistenteEstadoContext } from './assistente-context'
import { ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { ListaMensagens } from './ListaMensagens'
import type { AcaoNaMensagem, MensagemChat } from './tipos'

function mensagem(extra: Partial<MensagemChat> & { id: string }): MensagemChat {
  return {
    papel: 'assistente',
    texto: '',
    ferramentas: [],
    anexo: null,
    interrompida: false,
    erro: null,
    criadaEm: 0,
    ...extra,
  }
}

function desenhar(mensagens: MensagemChat[], enviando = false) {
  Element.prototype.scrollIntoView = vi.fn()
  render(
    <MemoryRouter>
      <AssistenteEstadoContext.Provider value={{ ...ESTADO_INICIAL_CONVERSA, mensagens, enviando }}>
        <AssistenteAcoesContext.Provider
          value={{
            enviar: vi.fn(),
            gerarDeNovo: vi.fn(),
            retomarTarefa: vi.fn(),
            descartarTarefa: vi.fn(),
            cancelar: vi.fn(),
            decidir: vi.fn(),
            abrir: vi.fn(),
            fechar: vi.fn(),
            limpar: vi.fn(),
          }}
        >
          <ListaMensagens />
        </AssistenteAcoesContext.Provider>
      </AssistenteEstadoContext.Provider>
    </MemoryRouter>,
  )
}

const PERGUNTA = mensagem({ id: 'u1', papel: 'usuario', texto: 'Qual a área?' })

describe('ListaMensagens: Gerar de novo', () => {
  it('aparece só na última resposta pronta', () => {
    desenhar([PERGUNTA, mensagem({ id: 'r1', texto: 'Cem hectares.' })])
    expect(screen.getByRole('button', { name: 'Gerar de novo' })).toBeInTheDocument()
  })

  it('não aparece enquanto a resposta é escrita', () => {
    desenhar([PERGUNTA, mensagem({ id: 'r1', texto: 'Cem hec' })], true)
    expect(screen.queryByRole('button', { name: 'Gerar de novo' })).not.toBeInTheDocument()
  })

  it('não aparece quando a pergunta tinha anexo', () => {
    desenhar([{ ...PERGUNTA, anexo: { nome: 'laudo.pdf' } }, mensagem({ id: 'r1', texto: 'Li.' })])
    expect(screen.queryByRole('button', { name: 'Gerar de novo' })).not.toBeInTheDocument()
  })

  it('não aparece na resposta que tem cartão de confirmação', () => {
    const acao: AcaoNaMensagem = {
      id: 'a1',
      tipo: 'editar',
      resumo: ['Fazenda: Esperança'],
      link: null,
      venceEm: '2099-01-01T12:00:00Z',
      situacao: 'aguardando',
      mensagem: null,
      linkSalvo: null,
      idDesfazer: null,
    }
    desenhar([PERGUNTA, mensagem({ id: 'r1', texto: 'Posso salvar?', acao })])
    expect(screen.queryByRole('button', { name: 'Gerar de novo' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiar resposta' })).toBeInTheDocument()
  })

  it('não aparece na resposta que tem o cartão da tarefa em espera', () => {
    const tarefaEmEspera = { titulo: 'cadastro de fazenda', informado: [], faltam: ['Área'] }
    desenhar([PERGUNTA, mensagem({ id: 'r1', texto: 'Certo.', tarefaEmEspera })])
    expect(screen.queryByRole('button', { name: 'Gerar de novo' })).not.toBeInTheDocument()
  })
})
