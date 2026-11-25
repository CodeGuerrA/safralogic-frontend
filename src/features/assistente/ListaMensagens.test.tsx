import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AssistenteAcoesContext, AssistenteEstadoContext } from './assistente-context'
import { ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import { ListaMensagens } from './ListaMensagens'
import type { MensagemChat } from './tipos'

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

describe('ListaMensagens: respostas', () => {
  it('nenhuma resposta tem Copiar nem Gerar de novo', () => {
    desenhar([PERGUNTA, mensagem({ id: 'r1', texto: 'Cem hectares.' })])
    expect(screen.getByText('Cem hectares.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gerar de novo' })).not.toBeInTheDocument()
  })
})
