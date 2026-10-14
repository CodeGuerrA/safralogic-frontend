import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { TalhaoFormDialog } from './TalhaoFormDialog'
import type { Talhao } from '@/api/tipos'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/farms')) {
      return json([
        { id: 10, producerId: 1, name: 'Fazenda Boa Vista' },
        { id: 20, producerId: 2, name: 'Fazenda Nunes' },
      ])
    }
    if (url.includes('/fields') && init?.method !== 'PUT') {
      return json({
        id: 200,
        farmId: 10,
        identification: 'Gleba Nova',
        area: 50,
        soilType: 'Argiloso',
      })
    }
    if (url.includes('/fields')) {
      return json({
        id: 100,
        farmId: 10,
        identification: 'Talhão 12',
        area: 148.5,
        soilType: 'Latossolo',
      })
    }
    return json([])
  })
}

const talhaoExistente: Talhao = {
  id: 100,
  farmId: 10,
  name: 'Talhão 12',
  area: 148.5,
  crop: 'Soja',
  soilType: 'Latossolo',
}

describe('TalhaoFormDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('em criação a partir de uma fazenda fixa, não mostra o seletor de fazenda', async () => {
    mockApi()
    renderComProviders(
      <TalhaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        fazendaFixaId={10}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.queryByLabelText('Fazenda')).not.toBeInTheDocument()
  })

  it('cria talhão enviando farmId, área numérica e cultura opcional', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()

    renderComProviders(
      <TalhaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        fazendaFixaId={10}
        aoSalvar={vi.fn()}
      />,
    )

    await usuario.type(screen.getByLabelText('Identificação'), 'Gleba Nova')
    await usuario.type(screen.getByLabelText('Área (ha)'), '50')
    await usuario.type(screen.getByLabelText('Tipo de solo'), 'Argiloso')
    await usuario.click(screen.getByRole('button', { name: 'Salvar talhão' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) => String(url).endsWith('/fields') && init?.method === 'POST',
      )
      expect(chamada).toBeDefined()
    })

    const chamada = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/fields') && init?.method === 'POST',
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo).toEqual({
      farmId: 10,
      identification: 'Gleba Nova',
      area: 50,
      soilType: 'Argiloso',
    })
  })

  it('recusa área zero ou negativa', async () => {
    mockApi()
    const usuario = userEvent.setup()

    renderComProviders(
      <TalhaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        fazendaFixaId={10}
        aoSalvar={vi.fn()}
      />,
    )

    await usuario.type(screen.getByLabelText('Identificação'), 'Gleba Nova')
    await usuario.type(screen.getByLabelText('Área (ha)'), '0')
    await usuario.type(screen.getByLabelText('Tipo de solo'), 'Argiloso')
    await usuario.click(screen.getByRole('button', { name: 'Salvar talhão' }))

    expect(
      await screen.findByText('A área precisa ser maior que zero.'),
    ).toBeInTheDocument()
  })

  it('em edição, preenche o form e envia PUT sem farmId', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()

    renderComProviders(
      <TalhaoFormDialog
        aberto
        aoMudarAberto={() => {}}
        talhao={talhaoExistente}
        aoSalvar={vi.fn()}
      />,
    )

    expect(screen.getByDisplayValue('Talhão 12')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Salvar talhão' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(([url]) =>
        String(url).includes('/fields/100'),
      )
      expect(chamada?.[1]?.method).toBe('PUT')
    })

    const chamada = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/fields/100'),
    )!
    const corpo = JSON.parse(String(chamada[1]?.body))
    expect(corpo.farmId).toBeUndefined()
    expect(corpo.currentCrop).toBe('Soja')
  })

  it('título diz a ação e Esc com algo digitado pergunta antes de descartar', async () => {
    mockApi()
    const aoMudarAberto = vi.fn()
    const usuario = userEvent.setup()
    renderComProviders(
      <TalhaoFormDialog
        aberto
        aoMudarAberto={aoMudarAberto}
        fazendaFixaId={10}
        aoSalvar={vi.fn()}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Cadastrar talhão' })).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Identificação'), 'Ab')
    await usuario.keyboard('{Escape}')

    expect(
      await screen.findByRole('alertdialog', { name: 'Descartar o cadastro?' }),
    ).toBeInTheDocument()
    expect(aoMudarAberto).not.toHaveBeenCalled()
  })
})
