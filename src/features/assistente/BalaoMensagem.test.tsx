import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AssistenteAcoesContext, AssistenteEstadoContext } from './assistente-context'
import { BalaoMensagem } from './BalaoMensagem'
import { ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import type { MensagemChat } from './tipos'

function mensagem(extra: Partial<MensagemChat>): MensagemChat {
  return {
    id: 'm1',
    papel: 'assistente',
    texto: 'A produtividade é **62 sc/ha**.',
    ferramentas: [],
    anexo: null,
    interrompida: false,
    erro: null,
    criadaEm: 0,
    ...extra,
  }
}

function desenhar(
  msg: MensagemChat,
  props: { ultima?: boolean; escrevendo?: boolean } = {},
) {
  render(
    <MemoryRouter>
      <AssistenteEstadoContext.Provider value={ESTADO_INICIAL_CONVERSA}>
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
          <BalaoMensagem mensagem={msg} {...props} />
        </AssistenteAcoesContext.Provider>
      </AssistenteEstadoContext.Provider>
    </MemoryRouter>,
  )
}

describe('BalaoMensagem: resposta do assistente', () => {
  it('a resposta pronta não tem Copiar nem Gerar de novo', () => {
    desenhar(mensagem({}), { ultima: true })
    expect(screen.getByText(/A produtividade é/)).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('enquanto a resposta é escrita, não há botão', () => {
    desenhar(mensagem({}), { ultima: true, escrevendo: true })
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('sem texto (só erro), o erro continua visível', () => {
    desenhar(mensagem({ texto: '', erro: 'Falha ao responder.' }))
    expect(screen.getByText('Falha ao responder.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
  })

  it('com escolhas, a pergunta vira o cabeçalho da caixa', () => {
    desenhar(
      mensagem({
        texto: 'Qual laudo você quer usar?',
        escolhas: [
          { rotulo: 'laudo-cerrado.pdf', valor: 'Usar o laudo laudo-cerrado.pdf', detalhe: 'Lido em 27/08/2026, 10h09' },
          { rotulo: 'laudo-real.pdf', valor: 'Usar o laudo laudo-real.pdf', detalhe: null },
        ],
      }),
      { ultima: true },
    )
    const grupo = screen.getByRole('group', { name: 'Qual laudo você quer usar?' })
    expect(grupo).toHaveTextContent(/^Qual laudo você quer usar\?/)
    expect(screen.getAllByText('Qual laudo você quer usar?')).toHaveLength(1)
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gerar de novo' })).not.toBeInTheDocument()
  })

  it('"Resposta interrompida." fica visível', () => {
    desenhar(mensagem({ interrompida: true }))
    expect(screen.getByText('Resposta interrompida.')).toBeInTheDocument()
  })

  it('a mensagem da pessoa mostra a pergunta e nenhuma ação de resposta', () => {
    desenhar(mensagem({ papel: 'usuario', texto: 'Qual a área?' }), { ultima: true })
    expect(screen.getByText('Qual a área?')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
