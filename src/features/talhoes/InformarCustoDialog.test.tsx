import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Ciclo } from '@/api/tipos'
import { InformarCustoDialog } from './InformarCustoDialog'

const safra: Ciclo = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
}

const op = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  fieldId: 100,
  cycleId: '1',
  type: 'SPRAYING',
  status: 'PENDING',
  date: '2026-10-20',
  time: '08:00:00',
  area: 120.5,
  productDescription: 'Fungicida',
  ...extra,
})

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

interface Chamada {
  readonly url: string
  readonly metodo: string
  readonly corpo?: Record<string, unknown>
}

/** Servidor falso: a lista sem custo paginada em 20 e o PATCH de custo, com a resposta escolhida. */
function mockApi(
  operacoes: Record<string, unknown>[],
  patch: (id: number) => Response = () => resposta(op(1, { cost: 1 })),
) {
  const restantes = [...operacoes]
  const chamadas: Chamada[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    const metodo = init?.method ?? 'GET'
    const corpo = init?.body
      ? (JSON.parse(String(init.body)) as Record<string, unknown>)
      : undefined
    chamadas.push({ url, metodo, corpo })
    if (metodo === 'PATCH') {
      const id = Number(/operations\/(\d+)\/cost/.exec(url)?.[1])
      const r = patch(id)
      if (r.ok) {
        const i = restantes.findIndex((o) => o.id === id)
        if (i >= 0) restantes.splice(i, 1)
      }
      return r
    }
    const pagina = Number(new URL(url, 'http://x').searchParams.get('page') ?? 0)
    return resposta({
      content: restantes.slice(pagina * 20, pagina * 20 + 20),
      page: {
        size: 20,
        number: pagina,
        totalElements: restantes.length,
        totalPages: Math.ceil(restantes.length / 20),
      },
    })
  })
  return chamadas
}

function abrir(aoMudarAberto = vi.fn()) {
  renderComProviders(
    <InformarCustoDialog aberto aoMudarAberto={aoMudarAberto} safra={safra} />,
  )
  return aoMudarAberto
}

describe('InformarCustoDialog', () => {
  afterEach(() => vi.restoreAllMocks())

  it('pede só as sem custo, 20 por página, e salva a linha por PATCH', async () => {
    const chamadas = mockApi([op(1), op(2, { type: 'FERTILIZING' })])
    abrir()
    const usuario = userEvent.setup()

    const campo = await screen.findByRole('textbox', {
      name: /Pulverização, 20\/10\/2026/,
    })
    expect(chamadas[0]?.url).toContain(
      '/cycles/1/operations?withoutCost=true&size=20&page=0',
    )
    expect(screen.getAllByRole('textbox')).toHaveLength(2)
    expect(screen.getByText('Mostrando 1–2 de 2')).toBeInTheDocument()

    await usuario.type(campo, '1.234,50')
    await usuario.click(
      screen.getByRole('button', { name: /Salvar custo, Pulverização/ }),
    )

    await waitFor(() => expect(chamadas.some((c) => c.metodo === 'PATCH')).toBe(true))
    const patch = chamadas.find((c) => c.metodo === 'PATCH')
    expect(patch?.url).toMatch(/\/operations\/1\/cost$/)
    expect(patch?.corpo).toEqual({ cost: 1234.5 })
    // A linha sai da lista; a outra continua.
    await waitFor(() =>
      expect(screen.queryByRole('textbox', { name: /Pulverização/ })).toBeNull(),
    )
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
  })

  it('operação finalizada também recebe o campo, marcada em texto', async () => {
    mockApi([op(3, { status: 'COMPLETED' })])
    abrir()
    expect(await screen.findByText(/\(finalizada\)/)).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeEnabled()
  })

  it('safra encerrada (422): mostra a mensagem no lugar da ação e trava o campo', async () => {
    mockApi([op(1)], () =>
      resposta(
        {
          code: 'OPERATION_COST_CYCLE_COMPLETED',
          message: 'Safra encerrada: o custo não muda depois do encerramento.',
        },
        422,
      ),
    )
    abrir()
    const usuario = userEvent.setup()
    await usuario.type(await screen.findByRole('textbox'), '10')
    await usuario.click(screen.getByRole('button', { name: /Salvar custo/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Safra encerrada: o custo não muda depois do encerramento.',
    )
    expect(screen.getByRole('textbox')).toBeDisabled()
    expect(screen.queryByRole('button', { name: /Salvar custo/ })).toBeNull()
  })

  it('custo recusado pelo servidor (400): a mensagem fica junto do campo da linha', async () => {
    mockApi([op(1), op(2)], (id) =>
      id === 1
        ? resposta(
            {
              code: 'OPERATION_INVALID_COST',
              messages: ['O custo não pode ser negativo.'],
            },
            400,
          )
        : resposta(op(2, { cost: 5 })),
    )
    abrir()
    const usuario = userEvent.setup()
    const campos = await screen.findAllByRole('textbox')
    await usuario.type(campos[0] as HTMLElement, '10')
    await usuario.click(
      screen.getAllByRole('button', { name: /Salvar custo/ })[0] as HTMLElement,
    )

    const alerta = await screen.findByText('O custo não pode ser negativo.')
    expect(alerta.closest('li')).toBe((campos[0] as HTMLElement).closest('li'))
    expect(screen.getAllByRole('textbox')).toHaveLength(2)
  })

  it('valor inválido no campo não chama o servidor', async () => {
    const chamadas = mockApi([op(1)])
    abrir()
    const usuario = userEvent.setup()
    await usuario.type(await screen.findByRole('textbox'), '-1')
    await usuario.click(screen.getByRole('button', { name: /Salvar custo/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('igual ou maior que zero')
    expect(chamadas.filter((c) => c.metodo === 'PATCH')).toHaveLength(0)
  })

  it('vazio: diz que todas têm custo e oferece o caminho de volta', async () => {
    mockApi([])
    const aoMudarAberto = abrir()
    expect(await screen.findByText('Todas as operações têm custo.')).toBeInTheDocument()
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Voltar ao resultado da safra' }))
    expect(aoMudarAberto).toHaveBeenCalledWith(false)
  })

  it('erro ao carregar: oferece tentar de novo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta({ message: 'Falhou' }, 500))
    abrir()
    expect(
      await screen.findByText('Não deu para carregar as operações sem custo'),
    ).toBeInTheDocument()
  })

  it('pagina de 20 em 20 e escreve "Mostrando 21–25 de 25"', async () => {
    const todas = Array.from({ length: 25 }, (_, i) => op(i + 1))
    const chamadas = mockApi(todas)
    abrir()
    const usuario = userEvent.setup()
    await screen.findAllByRole('textbox')
    expect(screen.getAllByRole('textbox')).toHaveLength(20)
    expect(screen.getByText(/Página 1 de 2, mostrando 1–20 de 25/)).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: /Próxima/ }))
    await waitFor(() => expect(screen.getAllByRole('textbox')).toHaveLength(5))
    expect(screen.getByText(/Página 2 de 2, mostrando 21–25 de 25/)).toBeInTheDocument()
    expect(chamadas.some((c) => c.url.includes('withoutCost=true&size=20&page=1'))).toBe(
      true,
    )
    expect(
      within(screen.getByRole('navigation', { name: 'Paginação' })).getByRole('button', {
        name: /Anterior/,
      }),
    ).toBeEnabled()
  })
  it('exatamente 20 operações cabem numa página só, sem navegação', async () => {
    mockApi(Array.from({ length: 20 }, (_, i) => op(i + 1)))
    abrir()
    await screen.findAllByRole('textbox')
    expect(screen.getAllByRole('textbox')).toHaveLength(20)
    expect(screen.getByText('Mostrando 1–20 de 20')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).toBeNull()
  })

  it('21 operações abrem a segunda página, com uma linha só', async () => {
    mockApi(Array.from({ length: 21 }, (_, i) => op(i + 1)))
    abrir()
    const usuario = userEvent.setup()
    await screen.findAllByRole('textbox')
    expect(screen.getByText(/Página 1 de 2, mostrando 1–20 de 21/)).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /Próxima/ }))
    await waitFor(() => expect(screen.getAllByRole('textbox')).toHaveLength(1))
    expect(screen.getByText(/Página 2 de 2, mostrando 21–21 de 21/)).toBeInTheDocument()
  })

  it('depois de salvar, o foco vai para o campo da linha vizinha', async () => {
    mockApi([op(1), op(2, { type: 'FERTILIZING' })])
    abrir()
    const usuario = userEvent.setup()
    await usuario.type(
      await screen.findByRole('textbox', { name: /Pulverização/ }),
      '100',
    )
    await usuario.click(
      screen.getByRole('button', { name: /Salvar custo, Pulverização/ }),
    )
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: /Adubação/ })).toHaveFocus(),
    )
  })

  it('valor inválido: o erro aparece ao sair do campo, sem chamar o servidor', async () => {
    const chamadas = mockApi([op(1)])
    abrir()
    const usuario = userEvent.setup()
    await usuario.type(await screen.findByRole('textbox', { name: /Pulverização/ }), '-5')
    await usuario.tab()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(chamadas.some((c) => c.metodo === 'PATCH')).toBe(false)
  })

  it('Salvar com o campo vazio devolve o foco ao campo', async () => {
    mockApi([op(1)])
    abrir()
    const usuario = userEvent.setup()
    const campo = await screen.findByRole('textbox', { name: /Pulverização/ })
    await usuario.click(
      screen.getByRole('button', { name: /Salvar custo, Pulverização/ }),
    )
    await waitFor(() => expect(campo).toHaveFocus())
    expect(screen.getByRole('alert')).toHaveTextContent('Digite o custo em reais.')
  })

  it('produto de pior caso (120 caracteres sem espaço) fica quebrável', async () => {
    mockApi([op(1, { productDescription: 'Fungicida'.padEnd(120, 'x') })])
    abrir()
    const nome = await screen.findByText(/^Fungicidaxxx/)
    expect(nome.className).toContain('[overflow-wrap:anywhere]')
  })
})
