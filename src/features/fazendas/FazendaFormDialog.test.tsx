import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { FazendaFormDialog } from './FazendaFormDialog'
import type { Fazenda } from '@/api/tipos'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/producers')) {
      return json([
        { id: 1, name: 'João Batista Moreira' },
        { id: 2, name: 'Maria Nunes' },
      ])
    }
    if (url.includes('/farms') && init?.method !== 'PUT') {
      return json({ id: 20, name: 'Fazenda Nova', city: 'Rio Verde', state: 'GO' })
    }
    if (url.includes('/farms')) {
      return json({ id: 10, name: 'Boa Vista', city: 'Rio Verde', state: 'GO' })
    }
    return json([])
  })
}

const fazendaExistente: Fazenda = {
  id: 10,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Rio Verde',
  state: 'GO',
  fieldCount: 2,
  latitude: null,
  longitude: null,
}

describe('FazendaFormDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('em criação a partir de um produtor fixo, não mostra o seletor de produtor', async () => {
    mockApi()
    renderComProviders(
      <FazendaFormDialog
        aberto
        aoMudarAberto={() => {}}
        produtorFixoId={1}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.queryByLabelText('Produtor')).not.toBeInTheDocument()
  })

  it('cria fazenda enviando producerId, cidade e UF em maiúsculo', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()

    renderComProviders(
      <FazendaFormDialog
        aberto
        aoMudarAberto={() => {}}
        produtorFixoId={1}
        aoSalvar={vi.fn()}
      />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Fazenda Nova')
    await usuario.type(screen.getByLabelText('Cidade'), 'Rio Verde')
    await usuario.type(screen.getByLabelText('UF'), 'go')
    await usuario.click(screen.getByRole('button', { name: 'Salvar fazenda' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) => String(url).endsWith('/farms') && init?.method === 'POST',
      )
      expect(chamada).toBeDefined()
    })

    const chamada = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/farms') && init?.method === 'POST',
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo).toEqual({
      name: 'Fazenda Nova',
      city: 'Rio Verde',
      state: 'GO',
      producerId: 1,
    })
  })

  it('recusa UF que não tenha exatamente 2 letras', async () => {
    mockApi()
    const usuario = userEvent.setup()

    renderComProviders(
      <FazendaFormDialog
        aberto
        aoMudarAberto={() => {}}
        produtorFixoId={1}
        aoSalvar={vi.fn()}
      />,
    )

    await usuario.type(screen.getByLabelText('Nome'), 'Fazenda Nova')
    await usuario.type(screen.getByLabelText('Cidade'), 'Rio Verde')
    await usuario.type(screen.getByLabelText('UF'), 'g')
    await usuario.click(screen.getByRole('button', { name: 'Salvar fazenda' }))

    expect(
      await screen.findByText('Digite a sigla do estado com 2 letras, como GO.'),
    ).toBeInTheDocument()
  })

  it('em edição, envia PUT sem producerId', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()

    renderComProviders(
      <FazendaFormDialog
        aberto
        aoMudarAberto={() => {}}
        fazenda={fazendaExistente}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.getByDisplayValue('Fazenda Boa Vista')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Salvar fazenda' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).includes('/farms/10'),
      )
      expect(chamada?.[1]?.method).toBe('PUT')
    })

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/farms/10'),
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo.producerId).toBeUndefined()
  })

  it('título diz a ação e Esc com algo digitado pergunta antes de descartar', async () => {
    mockApi()
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <FazendaFormDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        produtorFixoId={1}
        aoSalvar={vi.fn()}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Cadastrar fazenda' })).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Nome'), 'Ab')
    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar o cadastro?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })
})
