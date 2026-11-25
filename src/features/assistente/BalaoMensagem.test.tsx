import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  props: { ultima?: boolean; escrevendo?: boolean; podeGerarDeNovo?: boolean } = {},
) {
  const gerarDeNovo = vi.fn()
  render(
    <MemoryRouter>
      <AssistenteEstadoContext.Provider value={ESTADO_INICIAL_CONVERSA}>
        <AssistenteAcoesContext.Provider
          value={{
            enviar: vi.fn(),
            gerarDeNovo,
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
  return { gerarDeNovo }
}

describe('BalaoMensagem: resposta do assistente', () => {
  it('Copiar leva o Markdown cru da resposta', async () => {
    const usuario = userEvent.setup()
    desenhar(mensagem({}))

    await usuario.click(screen.getByRole('button', { name: 'Copiar resposta' }))

    expect(await navigator.clipboard.readText()).toBe('A produtividade é **62 sc/ha**.')
  })

  it('"Gerar de novo" aparece na última resposta pronta e dispara o reenvio', async () => {
    const usuario = userEvent.setup()
    const { gerarDeNovo } = desenhar(mensagem({}), { ultima: true, podeGerarDeNovo: true })

    await usuario.click(screen.getByRole('button', { name: 'Gerar de novo' }))

    expect(gerarDeNovo).toHaveBeenCalledOnce()
  })

  it('numa resposta que não é a última, só há Copiar', () => {
    desenhar(mensagem({}), { ultima: false, podeGerarDeNovo: false })
    expect(screen.getByRole('button', { name: 'Copiar resposta' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gerar de novo' })).not.toBeInTheDocument()
  })

  it('enquanto a resposta é escrita, a barra de ações fica escondida', () => {
    desenhar(mensagem({}), { ultima: true, escrevendo: true, podeGerarDeNovo: true })
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('sem texto (só erro), não há barra de ações e o erro continua visível', () => {
    desenhar(mensagem({ texto: '', erro: 'Falha ao responder.' }))
    expect(screen.getByText('Falha ao responder.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
  })

  it('com escolhas, a pergunta vira o cabeçalho da caixa e não há Copiar nem Gerar de novo', () => {
    desenhar(
      mensagem({
        texto: 'Qual laudo você quer usar?',
        escolhas: [
          { rotulo: 'laudo-cerrado.pdf', valor: 'Usar o laudo laudo-cerrado.pdf', detalhe: 'Lido em 27/08/2026, 10h09' },
          { rotulo: 'laudo-real.pdf', valor: 'Usar o laudo laudo-real.pdf', detalhe: null },
        ],
      }),
      { ultima: true, podeGerarDeNovo: true },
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
    desenhar(mensagem({ papel: 'usuario', texto: 'Qual a área?' }), { ultima: true, podeGerarDeNovo: true })
    expect(screen.getByText('Qual a área?')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Ações da resposta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
