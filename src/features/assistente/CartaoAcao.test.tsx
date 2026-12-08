import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AssistenteAcoesContext, AssistenteEstadoContext } from './assistente-context'
import { BalaoMensagem } from './BalaoMensagem'
import { ESTADO_INICIAL_CONVERSA } from './conversaReducer'
import type { AcaoNaMensagem, MensagemChat } from './tipos'

const FUTURO = '2099-01-01T12:00:00Z'

function acao(parcial: Partial<AcaoNaMensagem> = {}): AcaoNaMensagem {
  return {
    id: 'a1',
    tipo: 'editar',
    resumo: ['Fazenda: Esperança', 'Cidade: Sorriso → Sinop'],
    link: null,
    venceEm: FUTURO,
    entradaExigida: null,
    situacao: 'aguardando',
    mensagem: null,
    linkSalvo: null,
    idDesfazer: null,
    ...parcial,
  }
}

function mensagem(extra: Partial<MensagemChat>): MensagemChat {
  return {
    id: 'm1',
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

function desenhar(msg: MensagemChat, ultima = true) {
  const decidir = vi.fn().mockResolvedValue(undefined)
  const enviar = vi.fn()
  render(
    <MemoryRouter>
      <AssistenteEstadoContext.Provider value={ESTADO_INICIAL_CONVERSA}>
        <AssistenteAcoesContext.Provider
          value={{
            enviar,
            retomarTarefa: vi.fn(),
            descartarTarefa: vi.fn(),
            cancelar: vi.fn(),
            decidir,
            abrir: vi.fn(),
            fechar: vi.fn(),
            limpar: vi.fn(),
          }}
        >
          <BalaoMensagem mensagem={msg} ultima={ultima} />
        </AssistenteAcoesContext.Provider>
      </AssistenteEstadoContext.Provider>
    </MemoryRouter>,
  )
  return { decidir, enviar }
}

describe('CartaoAcao', () => {
  afterEach(() => vi.useRealTimers())

  it('aguardando: mostra o título, as linhas em rótulo e valor e os dois botões', () => {
    desenhar(mensagem({ acao: acao() }))
    expect(screen.getByRole('heading', { name: 'Alteração de cadastro' })).toBeInTheDocument()
    expect(screen.getByText('Fazenda')).toBeInTheDocument()
    expect(screen.getByText('Esperança')).toBeInTheDocument()
    expect(screen.getByText('Sorriso').tagName).toBe('DEL')
    expect(screen.getByText('Sinop')).toBeInTheDocument()
    expect(screen.getByText('Ainda não foi salvo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Descartar' })).toBeEnabled()
    expect(screen.getByText(/vale até \d{2}:\d{2}/)).toBeInTheDocument()
  })

  it('Confirmar chama decidir uma vez com a ação e a decisão', async () => {
    const { decidir } = desenhar(mensagem({ acao: acao() }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(decidir).toHaveBeenCalledTimes(1)
    expect(decidir).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }), 'confirmar')
  })

  it('Descartar chama decidir com cancelar', async () => {
    const { decidir } = desenhar(mensagem({ acao: acao() }))
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(decidir).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }), 'cancelar')
  })

  it('cadastro que pede documento: Confirmar só liga com o CPF completo e manda o número', async () => {
    const { decidir } = desenhar(mensagem({ acao: acao({ tipo: 'criar', entradaExigida: 'documento' }) }))
    const confirmar = screen.getByRole('button', { name: 'Confirmar' })
    expect(confirmar).toBeDisabled()
    expect(screen.getByText('Vai direto ao sistema, sem passar pelo assistente.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('CPF ou CNPJ'), '529.982.247-2')
    expect(confirmar).toBeDisabled()
    await userEvent.type(screen.getByLabelText('CPF ou CNPJ'), '5')
    expect(confirmar).toBeEnabled()
    await userEvent.click(confirmar)
    expect(decidir).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }), 'confirmar', '529.982.247-25')
  })

  it('proposta que não pede documento não mostra o campo', () => {
    desenhar(mensagem({ acao: acao() }))
    expect(screen.queryByLabelText('CPF ou CNPJ')).not.toBeInTheDocument()
  })

  it('enviando: os dois botões ficam desligados', () => {
    desenhar(mensagem({ acao: acao({ situacao: 'enviando' }) }))
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Descartar' })).toBeDisabled()
  })

  it('salva: escreve Salvo, a mensagem do servidor, Abrir e Desfazer', async () => {
    const { decidir } = desenhar(
      mensagem({ acao: acao({ situacao: 'salva', mensagem: 'Fazenda atualizada.', linkSalvo: '/fazendas/12', idDesfazer: 'u1' }) }),
    )
    expect(screen.getByText('Salvo')).toBeInTheDocument()
    expect(screen.getByText('Fazenda atualizada.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir' })).toHaveAttribute('href', '/fazendas/12')
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(decidir).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }), 'desfazer')
  })

  it('salva sem idDesfazer não oferece Desfazer', () => {
    desenhar(mensagem({ acao: acao({ situacao: 'salva', mensagem: 'Feito.' }) }))
    expect(screen.queryByRole('button', { name: 'Desfazer' })).not.toBeInTheDocument()
  })

  it.each([
    ['desfeita', 'Desfeito'],
    ['cancelada', 'Descartado'],
    ['vencida', 'Venceu'],
    ['substituida', 'Substituída'],
    ['falhou', 'Não salvou'],
  ] as const)('%s: diz "%s" em texto e não tem botão de decidir', (situacao, texto) => {
    desenhar(mensagem({ acao: acao({ situacao }) }))
    expect(screen.getByText(texto)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('substituída diz por quê', () => {
    desenhar(mensagem({ acao: acao({ situacao: 'substituida' }) }))
    expect(screen.getByText('Substituída por um pedido mais novo.')).toBeInTheDocument()
  })

  it('falhou mostra o motivo do servidor', () => {
    desenhar(mensagem({ acao: acao({ situacao: 'falhou', mensagem: 'Cidade inexistente.' }) }))
    expect(screen.getByRole('alert')).toHaveTextContent('Cidade inexistente.')
  })

  it('aguardando com erro de rede permite tentar de novo', () => {
    desenhar(mensagem({ acao: acao({ mensagem: 'Sem conexão.' }) }))
    expect(screen.getByRole('alert')).toHaveTextContent('Sem conexão.')
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled()
  })

  it('vira vencida na tela quando o prazo passa, sem esperar o servidor', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-16T12:00:00Z'))
    desenhar(mensagem({ acao: acao({ venceEm: '2026-11-16T12:10:00Z' }) }))
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled()
    act(() => {
      vi.advanceTimersByTime(10 * 60_000 + 50)
    })
    expect(screen.getByText('Venceu')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument()
  })

  it('link de fora do portal nunca vira Abrir (já filtrado na API; aqui, ausência)', () => {
    desenhar(mensagem({ acao: acao({ situacao: 'salva', mensagem: 'Ok.', linkSalvo: null }) }))
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('EscolhasMensagem', () => {
  const escolhas = [
    { rotulo: 'laudo-cerrado.pdf', valor: 'Calcular a calagem do laudo laudo-cerrado.pdf', detalhe: 'Lido em 25/11/2026, 10h09' },
    { rotulo: 'Análise Boa Vista.pdf', valor: 'Calcular a calagem do laudo Análise Boa Vista.pdf', detalhe: null },
  ]
  const linha = (nome: RegExp) => screen.getByRole('button', { name: nome })

  it('a lista é rotulada pela pergunta e mostra título e detalhe em cada linha', () => {
    desenhar(mensagem({ texto: 'Qual laudo você quer usar?', escolhas }))
    expect(screen.getByRole('group', { name: 'Qual laudo você quer usar?' })).toBeInTheDocument()
    expect(linha(/laudo-cerrado\.pdf/)).toHaveTextContent('Lido em 25/11/2026, 10h09')
    expect(screen.getByText('Ou responda com o número.')).toBeInTheDocument()
  })

  it('tocar envia o pedido inteiro, marca a escolhida e desliga as demais', async () => {
    const { enviar } = desenhar(mensagem({ texto: 'Qual laudo você quer usar?', escolhas }))
    await userEvent.click(linha(/Análise Boa Vista/))
    expect(enviar).toHaveBeenCalledTimes(1)
    expect(enviar).toHaveBeenCalledWith('Calcular a calagem do laudo Análise Boa Vista.pdf')
    expect(linha(/Análise Boa Vista/)).toHaveAttribute('aria-current', 'true')
    expect(linha(/Análise Boa Vista/)).toHaveTextContent('Escolhido')
    expect(linha(/laudo-cerrado/)).toBeDisabled()
    expect(screen.queryByText('Ou responda com o número.')).not.toBeInTheDocument()
  })

  it('escolhas encerradas ficam desligadas e sem rodapé', () => {
    desenhar(mensagem({ texto: 'Qual laudo você quer usar?', escolhas }), false)
    for (const nome of [/laudo-cerrado/, /Análise Boa Vista/]) expect(linha(nome)).toBeDisabled()
    expect(screen.queryByText('Ou responda com o número.')).not.toBeInTheDocument()
  })
})
