import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ModalPadrao } from './modal-padrao'

function ModalDeTeste({
  aoEnviar = vi.fn(),
  somenteLeitura = false,
  desabilitado = false,
  erro = null as string | null,
}) {
  const [aberto, setAberto] = useState(true)
  const [nome, setNome] = useState('')
  return (
    <>
      <p>{aberto ? 'modal aberto' : 'modal fechado'}</p>
      <ModalPadrao
        aberto={aberto}
        aoMudarAberto={setAberto}
        titulo="Cadastrar produtor"
        descricao="Dados do produtor."
        rotuloPrincipal={somenteLeitura ? undefined : 'Salvar produtor'}
        aoEnviar={aoEnviar}
        desabilitado={desabilitado}
        erro={erro}
        alterado={nome !== ''}
        oQueSePerde="o cadastro"
      >
        <label htmlFor="nome">Nome</label>
        <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      </ModalPadrao>
    </>
  )
}

describe('ModalPadrao (UI-03)', () => {
  it('sem nada digitado, fecha direto', async () => {
    const usuario = userEvent.setup()
    render(<ModalDeTeste />)

    await usuario.keyboard('{Escape}')

    expect(screen.getByText('modal fechado')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it.each([
    ['Esc', (u: ReturnType<typeof userEvent.setup>) => u.keyboard('{Escape}')],
    [
      'o X',
      (u: ReturnType<typeof userEvent.setup>) =>
        u.click(screen.getByRole('button', { name: 'Fechar' })),
    ],
    [
      'Cancelar',
      (u: ReturnType<typeof userEvent.setup>) =>
        u.click(screen.getByRole('button', { name: 'Cancelar' })),
    ],
  ])('com algo digitado, %s pergunta antes de descartar', async (_, fechar) => {
    const usuario = userEvent.setup()
    render(<ModalDeTeste />)
    await usuario.type(screen.getByLabelText('Nome'), 'João')

    await fechar(usuario)

    const confirmacao = await screen.findByRole('alertdialog', {
      name: 'Descartar o cadastro?',
    })
    expect(confirmacao).toBeInTheDocument()
    expect(screen.getByText('modal aberto')).toBeInTheDocument()
  })

  it('"Continuar editando" mantém o que foi digitado', async () => {
    const usuario = userEvent.setup()
    render(<ModalDeTeste />)
    await usuario.type(screen.getByLabelText('Nome'), 'João')
    await usuario.keyboard('{Escape}')

    await usuario.click(await screen.findByRole('button', { name: 'Continuar editando' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Nome')).toHaveValue('João')
    expect(screen.getByText('modal aberto')).toBeInTheDocument()
  })

  it('"Descartar" fecha o modal', async () => {
    const usuario = userEvent.setup()
    render(<ModalDeTeste />)
    await usuario.type(screen.getByLabelText('Nome'), 'João')
    await usuario.keyboard('{Escape}')

    await usuario.click(await screen.findByRole('button', { name: 'Descartar' }))

    expect(screen.getByText('modal fechado')).toBeInTheDocument()
  })

  it('Enter num campo envia pelo botão principal', async () => {
    const aoEnviar = vi.fn()
    const usuario = userEvent.setup()
    render(<ModalDeTeste aoEnviar={aoEnviar} />)

    await usuario.type(screen.getByLabelText('Nome'), 'João{Enter}')

    expect(aoEnviar).toHaveBeenCalledTimes(1)
  })

  it('desabilitado, nem o botão nem o Enter enviam', async () => {
    const aoEnviar = vi.fn()
    const usuario = userEvent.setup()
    render(<ModalDeTeste aoEnviar={aoEnviar} desabilitado />)

    expect(screen.getByRole('button', { name: 'Salvar produtor' })).toBeDisabled()
    await usuario.type(screen.getByLabelText('Nome'), 'João{Enter}')

    expect(aoEnviar).not.toHaveBeenCalled()
  })

  it('mostra o erro do servidor no topo do conteúdo', () => {
    render(<ModalDeTeste erro="Já existe um produtor com esse CPF." />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Já existe um produtor com esse CPF.',
    )
  })

  it('sem botão principal, é só leitura: o rodapé tem só "Fechar"', () => {
    render(<ModalDeTeste somenteLeitura />)

    const dialogo = screen.getByRole('dialog', { name: 'Cadastrar produtor' })
    expect(dialogo).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Fechar' })).toHaveLength(2)
  })
})

function AbreSemTrigger() {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setAberto(true)}>
        Abrir: visita
      </button>
      <ModalPadrao aberto={aberto} aoMudarAberto={setAberto} titulo="Visita">
        <p>Conteúdo</p>
      </ModalPadrao>
    </>
  )
}

describe('ModalPadrao: foco ao fechar', () => {
  it('aberta pelo estado (sem Dialog.Trigger), devolve o foco a quem abriu', async () => {
    const usuario = userEvent.setup()
    render(<AbreSemTrigger />)
    const abrir = screen.getByRole('button', { name: 'Abrir: visita' })

    abrir.focus()
    await usuario.keyboard('{Enter}')
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(abrir).toHaveFocus()
  })
})
