import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { ItemBibliotecaFormDialog } from './ItemBibliotecaFormDialog'
import type { ItemBiblioteca } from '@/api/tipos'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const itemExistente: ItemBiblioteca = {
  id: 5,
  name: 'Ferrugem Asiática',
  type: 'DISEASE',
}

describe('ItemBibliotecaFormDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('cria item com o tipo padrão (Praga) quando o usuário não troca o seletor', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(json({ id: 20, name: 'Lagarta-elasmo', type: 'PEST' }))
    const aoSalvar = vi.fn()
    const usuario = userEvent.setup()

    renderComProviders(
      <ItemBibliotecaFormDialog aberto aoMudarAberto={() => {}} aoSalvar={aoSalvar} />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Lagarta-elasmo')
    await usuario.click(screen.getByRole('button', { name: 'Salvar item' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/agricultural-libraries'),
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo).toEqual({ name: 'Lagarta-elasmo', type: 'PEST' })
    expect(chamada[1]?.method).toBe('POST')
  })

  it('recusa nome vazio sem chamar a API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
    const usuario = userEvent.setup()

    renderComProviders(
      <ItemBibliotecaFormDialog aberto aoMudarAberto={() => {}} aoSalvar={vi.fn()} />,
    )

    await usuario.click(screen.getByRole('button', { name: 'Salvar item' }))

    expect(
      await screen.findByText('Digite o nome da praga, doença ou deficiência.'),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('preenche o form em modo edição e envia PUT pro id certo', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(itemExistente))
    const usuario = userEvent.setup()

    renderComProviders(
      <ItemBibliotecaFormDialog
        aberto
        aoMudarAberto={() => {}}
        item={itemExistente}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.getByDisplayValue('Ferrugem Asiática')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Editar item da biblioteca' }),
    ).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Salvar item' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).includes('/agricultural-libraries/5'),
      )
      expect(chamada?.[1]?.method).toBe('PUT')
    })
  })

  it('mostra o erro da API sem fechar o modal', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      json({ messages: ['Já existe um item com esse nome.'] }, 409),
    )
    const aoSalvar = vi.fn()
    const usuario = userEvent.setup()

    renderComProviders(
      <ItemBibliotecaFormDialog aberto aoMudarAberto={() => {}} aoSalvar={aoSalvar} />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Duplicado')
    await usuario.click(screen.getByRole('button', { name: 'Salvar item' }))

    expect(
      await screen.findByText('Já existe um item com esse nome.'),
    ).toBeInTheDocument()
    expect(aoSalvar).not.toHaveBeenCalled()
  })

  it('título diz a ação e Esc com algo digitado pergunta antes de descartar', async () => {
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <ItemBibliotecaFormDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        aoSalvar={vi.fn()}
      />,
    )
    expect(
      screen.getByRole('dialog', { name: 'Cadastrar item na biblioteca' }),
    ).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Nome'), 'Ab')
    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar o cadastro?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })
})
