import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PainelVisitas } from './PainelVisitas'
import { esperarBusca } from '@/test/filtros'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const cicloAtivo = [
  {
    id: 900,
    fieldId: 100,
    name: 'Safra Soja 2025/26',
    culture: 'Soja',
    startDate: '2025-10-01',
    endDate: null,
    status: 'ACTIVE',
  },
]

const visitaAberta = {
  id: 800,
  fieldId: 100,
  cycleId: 900,
  title: 'Visita de rotina',
  date: '2026-08-17',
  horaInicio: '06:50:00',
  dataFim: null,
  horaFim: null,
  diagnostico: '',
  atividades: 'Inspeção geral.',
  proximasEtapas: '',
  fotos: [],
  status: 'OPEN',
  diagnosticItems: [],
  createdAt: '2026-08-17T06:50:00',
  updatedAt: '2026-08-17T06:50:00',
}

const visitaFinalizada = {
  ...visitaAberta,
  id: 801,
  title: 'Monitoramento de pragas',
  status: 'FINALIZED',
  horaFim: '08:40:00',
  diagnosticItems: [
    { id: 2, name: 'Lagarta-do-cartucho', type: 'PEST', nivel: 'MODERADO' },
  ],
}

function mockApi({
  ciclos = cicloAtivo,
  visitas = [visitaAberta, visitaFinalizada],
}: { ciclos?: unknown[]; visitas?: unknown[] } = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    const metodo = init?.method ?? 'GET'

    if (metodo === 'DELETE') return new Response(null, { status: 204 })
    if (url.includes('/finalize')) {
      return json({ ...visitaAberta, status: 'FINALIZED', horaFim: '09:00:00' })
    }
    if (url.includes('/photos')) {
      return json({ ...visitaAberta, id: 802, fotos: ['nova-chave.jpg'] })
    }
    if (url.includes('/agricultural-libraries')) {
      return json([{ id: 2, name: 'Lagarta-do-cartucho', type: 'PEST' }])
    }
    if (url.includes('/cycles')) return json(ciclos)
    if (metodo === 'POST' && url.includes('/visits')) {
      const corpo = JSON.parse(String(init?.body)) as Record<string, unknown>
      return json({
        ...visitaAberta,
        id: 802,
        title: corpo.title,
        diagnosticItems: [],
      })
    }
    if (url.includes('/visits')) return json(visitas)
    return json([])
  })
}

describe('PainelVisitas', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sem ciclo ativo, desabilita "Registrar visita" e explica o porquê', async () => {
    mockApi({ ciclos: [] })
    renderComProviders(<PainelVisitas talhaoId={100} />)

    const botao = await screen.findByRole('button', { name: /Registrar visita/ })
    expect(botao).toBeDisabled()
    expect(
      await screen.findByText('Inicie a safra do talhão antes de registrar uma visita.'),
    ).toBeInTheDocument()
  })

  it('lista visitas em colunas: aberta com ações à vista, finalizada só com Abrir', async () => {
    mockApi()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    expect(await screen.findByText('Visita de rotina')).toBeInTheDocument()
    expect(screen.getByText('Monitoramento de pragas')).toBeInTheDocument()
    expect(screen.getByText('Finalizada')).toBeInTheDocument()
    expect(screen.getByText('Em andamento')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Finalizar: visita Visita de rotina' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Excluir visita Visita de rotina' }),
    ).toBeInTheDocument()
    // Finalizada não se finaliza nem se exclui por aqui.
    expect(
      screen.queryByRole('button', { name: 'Finalizar: visita Monitoramento de pragas' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Abrir: visita Monitoramento de pragas' }),
    ).toBeInTheDocument()
  })

  it('a busca acha pela data como a pessoa lê', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await screen.findByText('Visita de rotina')
    await usuario.type(screen.getByRole('searchbox'), '17/08/2026')
    await esperarBusca()

    expect(screen.getByText('Visita de rotina')).toBeInTheDocument()
    await usuario.clear(screen.getByRole('searchbox'))
    await usuario.type(screen.getByRole('searchbox'), 'Finalizada')
    await esperarBusca()
    expect(screen.queryByText('Visita de rotina')).not.toBeInTheDocument()
    expect(screen.getByText('Monitoramento de pragas')).toBeInTheDocument()
  })

  it('clicar na visita finalizada abre a leitura em partes, sem ações de edição', async () => {
    mockApi()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await userEvent.click(await screen.findByText('Monitoramento de pragas'))

    const dialog = await screen.findByRole('dialog', { name: 'Monitoramento de pragas' })
    for (const parte of [
      'A visita',
      'O que foi visto',
      'O que foi feito',
      'Recomendações',
    ]) {
      expect(within(dialog).getByRole('heading', { name: parte })).toBeInTheDocument()
    }
    expect(within(dialog).getByText('Finalizada')).toBeInTheDocument()
    expect(within(dialog).getByText('08:40')).toBeInTheDocument()
    // Um dado por linha, com nome: o item diagnosticado é o rótulo e a severidade, o valor.
    expect(within(dialog).getByText('Lagarta-do-cartucho')).toBeInTheDocument()
    expect(within(dialog).getByText('Moderado')).toBeInTheDocument()
    // Esperado numa visita encerrada e vazio: diz que não foi registrado, não some.
    expect(within(dialog).getAllByText('Não registrado').length).toBeGreaterThan(0)
    expect(
      within(dialog).queryByRole('button', { name: /Editar visita|Finalizar visita/ }),
    ).not.toBeInTheDocument()
    // O X do canto e o "Fechar" do rodapé.
    expect(within(dialog).getAllByRole('button', { name: 'Fechar' })).toHaveLength(2)
  })

  it('Esc fecha a janela da visita', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await usuario.click(await screen.findByText('Monitoramento de pragas'))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await usuario.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('a visita abre pelo teclado: o título é um botão; em andamento oferece Editar e Finalizar', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    const titulo = await screen.findByRole('button', { name: 'Visita de rotina' })
    titulo.focus()
    await usuario.keyboard('{Enter}')

    const dialog = await screen.findByRole('dialog', { name: 'Visita de rotina' })
    expect(within(dialog).getByText('Inspeção geral.')).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: 'Finalizar visita' }),
    ).toBeInTheDocument()

    await usuario.click(within(dialog).getByRole('button', { name: 'Editar visita' }))
    expect(
      await screen.findByRole('dialog', { name: 'Editar visita' }),
    ).toBeInTheDocument()
  })

  it('sem safra e sem visita, o vazio leva para a aba Safras', async () => {
    mockApi({ ciclos: [], visitas: [] })
    const irParaSafras = vi.fn()
    renderComProviders(<PainelVisitas talhaoId={100} aoIrParaSafras={irParaSafras} />)

    await userEvent.click(await screen.findByRole('button', { name: 'Ir para Safras' }))
    expect(irParaSafras).toHaveBeenCalled()
  })

  it('cria visita com diagnóstico selecionado', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await usuario.click(await screen.findByRole('button', { name: /Registrar visita/ }))
    const dialog = screen.getByRole('dialog')

    await usuario.type(within(dialog).getByLabelText('Título'), 'Visita nova de teste')
    await usuario.type(
      within(dialog).getByPlaceholderText('Buscar praga, doença ou deficiência...'),
      'lagarta',
    )
    expect(await within(dialog).findByText('Lagarta-do-cartucho')).toBeInTheDocument()
    await usuario.click(within(dialog).getByText('+ Adicionar'))
    expect(within(dialog).getByText('Lagarta-do-cartucho')).toBeInTheDocument()

    await usuario.click(within(dialog).getByRole('button', { name: 'Salvar visita' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/fields/100/visits') && init?.method === 'POST',
      )
      expect(chamada).toBeDefined()
      const corpo = JSON.parse(String(chamada?.[1]?.body)) as {
        diagnosticItems: { name: string; nivel: string }[]
      }
      expect(corpo.diagnosticItems).toEqual([
        { name: 'Lagarta-do-cartucho', nivel: 'LEVE' },
      ])
    })
  })

  it('recusa foto que não é imagem', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await usuario.click(await screen.findByRole('button', { name: /Registrar visita/ }))
    const dialog = screen.getByRole('dialog')

    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement
    const arquivoInvalido = new File(['x'], 'laudo.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [arquivoInvalido] } })

    expect(
      await within(dialog).findByText('Formato inválido. Use JPG, PNG ou WEBP.'),
    ).toBeInTheDocument()
  })

  it('aceita foto válida e mostra na galeria', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await usuario.click(await screen.findByRole('button', { name: /Registrar visita/ }))
    const dialog = screen.getByRole('dialog')

    const input = dialog.querySelector('input[type="file"]') as HTMLInputElement
    const arquivoValido = new File([new Uint8Array(1024)], 'foto.jpg', {
      type: 'image/jpeg',
    })
    fireEvent.change(input, { target: { files: [arquivoValido] } })

    expect(await within(dialog).findByAltText('foto.jpg')).toBeInTheDocument()
    expect(within(dialog).getByText('Fotos (1/8)')).toBeInTheDocument()
  })

  it('finalizar visita confirma e dispara PUT', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Finalizar: visita Visita de rotina' }),
    )
    const dialog = screen.getByRole('alertdialog')
    await usuario.click(within(dialog).getByRole('button', { name: 'Finalizar' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/visits/800/finalize') && init?.method === 'PUT',
      )
      expect(chamada).toBeDefined()
    })
  })

  it('excluir visita confirma e dispara DELETE', async () => {
    const fetchMock = mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<PainelVisitas talhaoId={100} />)

    await usuario.click(
      await screen.findByRole('button', { name: 'Excluir visita Visita de rotina' }),
    )
    const dialog = screen.getByRole('alertdialog')
    await usuario.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) => String(url).endsWith('/visits/800') && init?.method === 'DELETE',
      )
      expect(chamada).toBeDefined()
    })
  })
})
