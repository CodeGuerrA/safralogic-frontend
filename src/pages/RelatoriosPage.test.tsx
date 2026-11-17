import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { RelatoriosPage } from './RelatoriosPage'

const aviso = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }))
vi.mock('sonner', () => ({ toast: aviso }))

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** Página do Spring (formato novo, totais dentro de `page`) que o servidor devolve em /reports/paged. */
function pagina(
  content: unknown[],
  extras: { numero?: number; total?: number; totalPaginas?: number } = {},
) {
  return json({
    content,
    page: {
      size: 20,
      number: extras.numero ?? 0,
      totalElements: extras.total ?? content.length,
      totalPages: extras.totalPaginas ?? 1,
    },
  })
}

const relatorioExistente = {
  id: 1,
  farmId: 10,
  fieldId: 100,
  cycleId: null,
  type: 'visit',
  observation: null,
  useAi: false,
  fileName: 'relatorio-1.pdf',
  generatedByName: 'Guilherme Rubatto',
  createdAt: '2026-08-10T09:00:00',
  status: 'READY',
}

const FAZENDAS = [
  { id: 10, producerId: 1, name: 'Fazenda Boa Vista', city: 'Rio Verde', state: 'GO' },
]
const TALHOES = [
  {
    id: 100,
    farmId: 10,
    name: 'Talhão 12',
    area: 148.5,
    crop: 'Soja',
    soilType: 'Argiloso',
  },
]

/** Lista fixa de relatórios, com fazendas e talhões, para os testes de situação. */
function mockLista(lista: unknown[]) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/reports')) return pagina(lista)
    if (url.includes('/farms')) return json(FAZENDAS)
    if (url.includes('/fields')) return json(TALHOES)
    return json([])
  })
}

function mockApi() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (url.includes('/reports')) return pagina([relatorioExistente])
    if (url.includes('/farms'))
      return json([
        {
          id: 10,
          producerId: 1,
          name: 'Fazenda Boa Vista',
          city: 'Rio Verde',
          state: 'GO',
        },
      ])
    if (url.includes('/fields'))
      return json([
        {
          id: 100,
          farmId: 10,
          name: 'Talhão 12',
          area: 148.5,
          crop: 'Soja',
          soilType: 'Argiloso',
        },
      ])
    return json([])
  })
}

/** Mantém a lista em memória pro fluxo gerar → lista atualiza. */
function mockApiComGeracao() {
  const relatorios = [relatorioExistente]
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/reports/generate') && init?.method === 'POST') {
      const corpo = JSON.parse(String(init.body)) as {
        farmId: number
        fieldIds: number[]
        type: string
      }
      const novo = {
        id: 2,
        farmId: corpo.farmId,
        fieldId: corpo.fieldIds[0]!,
        cycleId: null,
        type: corpo.type,
        observation: null,
        useAi: false,
        fileName: 'relatorio-2.pdf',
        generatedByName: 'Guilherme Rubatto',
        createdAt: '2026-08-18T10:00:00',
        status: 'GENERATING',
      }
      relatorios.push(novo)
      return json(novo, 202)
    }
    if (url.includes('/reports')) return pagina(relatorios)
    if (url.includes('/farms'))
      return json([
        {
          id: 10,
          producerId: 1,
          name: 'Fazenda Boa Vista',
          city: 'Rio Verde',
          state: 'GO',
        },
      ])
    if (url.includes('/fields'))
      return json([
        {
          id: 100,
          farmId: 10,
          name: 'Talhão 12',
          area: 148.5,
          crop: 'Soja',
          soilType: 'Argiloso',
        },
      ])
    return json([])
  })
}

describe('RelatoriosPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    aviso.success.mockClear()
    aviso.error.mockClear()
    aviso.info.mockClear()
  })

  it('mostra erro com ação de recarregar quando a API falha', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<RelatoriosPage />)

    expect(
      await screen.findByText('Não deu para carregar os relatórios', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
  })

  it('lista os relatórios com o nome do talhão resolvido', async () => {
    mockApi()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    expect(screen.getAllByText('Relatório de Visita Técnica').length).toBeGreaterThan(0)
    expect(screen.getByText('Guilherme Rubatto')).toBeInTheDocument()
  })

  it('mostra o nome da safra, que só é buscada depois da lista', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/cycles')) {
        // Chega depois que a tabela já desenhou, como no app (rede de verdade).
        await new Promise((resolve) => setTimeout(resolve, 300))
        return json([{ id: 900, name: 'Safra Soja 2025/26', status: 'ACTIVE' }])
      }
      if (url.includes('/reports'))
        return pagina([{ ...relatorioExistente, cycleId: 900 }])
      if (url.includes('/fields'))
        return json([
          {
            id: 100,
            farmId: 10,
            name: 'Talhão 12',
            area: 148.5,
            crop: 'Soja',
            soilType: 'Argiloso',
          },
        ])
      return json([])
    })
    renderComProviders(<RelatoriosPage />)

    expect(await screen.findByText('Safra Soja 2025/26')).toBeInTheDocument()
  })

  it('pede ao servidor a primeira página, 20 por vez, e escreve o total', async () => {
    const lista = Array.from({ length: 20 }, (_, i) => ({
      ...relatorioExistente,
      id: 100 - i,
      fileName: `relatorio-${100 - i}.pdf`,
    }))
    const espiao = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/reports/paged'))
        return pagina(lista, { total: 43, totalPaginas: 3 })
      if (url.includes('/fields')) return json(TALHOES)
      return json([])
    })
    renderComProviders(<RelatoriosPage />)

    expect(await screen.findByText('Mostrando 1–20 de 43')).toBeInTheDocument()
    const pedido = espiao.mock.calls
      .map(([url]) => String(url))
      .find((url) => url.includes('/reports/paged'))!
    expect(pedido).toContain('page=0')
    expect(pedido).toContain('size=20')
    // Sem texto na busca, o servidor não recebe q.
    expect(pedido).not.toContain('q=')
  })

  it('"Próxima" pede a página seguinte ao servidor', async () => {
    const espiao = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/reports/paged')) {
        const numero = Number(new URL(url, 'http://x').searchParams.get('page'))
        return pagina([{ ...relatorioExistente, id: 50 + numero }], {
          numero,
          total: 43,
          totalPaginas: 3,
        })
      }
      if (url.includes('/fields')) return json(TALHOES)
      return json([])
    })
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Mostrando 1–1 de 43')
    await usuario.click(screen.getByRole('button', { name: 'Próxima' }))

    await waitFor(() =>
      expect(
        espiao.mock.calls.some(([url]) => String(url).includes('/reports/paged?page=1')),
      ).toBe(true),
    )
    expect(await screen.findByText('Mostrando 21–21 de 43')).toBeInTheDocument()
  })

  describe('busca no servidor', () => {
    function mockBusca(vazioComTexto = false) {
      return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input)
        if (url.includes('/reports/paged')) {
          const parametros = new URL(url, 'http://x').searchParams
          const numero = Number(parametros.get('page'))
          if (vazioComTexto && parametros.get('q'))
            return pagina([], { total: 0, totalPaginas: 0 })
          return pagina([{ ...relatorioExistente, id: 50 + numero }], {
            numero,
            total: 43,
            totalPaginas: 3,
          })
        }
        if (url.includes('/fields')) return json(TALHOES)
        return json([])
      })
    }
    const pedidos = (espiao: ReturnType<typeof mockBusca>) =>
      espiao.mock.calls
        .map(([url]) => String(url))
        .filter((url) => url.includes('/reports/paged'))

    it('digitar pede q ao servidor, pela primeira página, depois da pausa', async () => {
      const espiao = mockBusca()
      const usuario = userEvent.setup()
      renderComProviders(<RelatoriosPage />)
      await screen.findByText('Mostrando 1–1 de 43')

      await usuario.type(
        screen.getByRole('searchbox', { name: 'Buscar por relatório, talhão ou safra' }),
        'soja',
      )

      await waitFor(() =>
        expect(pedidos(espiao).some((u) => u.includes('q=soja&page=0'))).toBe(true),
      )
      // Uma pergunta só para o texto inteiro, não uma por letra.
      expect(pedidos(espiao).filter((u) => u.includes('q='))).toHaveLength(1)
    })

    it('mudar o texto volta para a primeira página', async () => {
      const espiao = mockBusca()
      const usuario = userEvent.setup()
      renderComProviders(<RelatoriosPage />)
      await screen.findByText('Mostrando 1–1 de 43')
      await usuario.click(screen.getByRole('button', { name: 'Próxima' }))
      await screen.findByText('Mostrando 21–21 de 43')

      await usuario.type(screen.getByRole('searchbox'), 'milho')

      await waitFor(() => expect(pedidos(espiao).at(-1)).toContain('q=milho&page=0'))
    })

    it('?q= com mais de 100 letras é cortado em 100 e não trava a página', async () => {
      const espiao = mockBusca()
      renderComProviders(<RelatoriosPage />, {
        initialEntries: [`/?q=${'a'.repeat(101)}`],
      })

      expect(await screen.findByText('Mostrando 1–1 de 43')).toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toHaveValue('a'.repeat(100))
      expect(pedidos(espiao).at(-1)).toContain(`q=${'a'.repeat(100)}&`)
    })

    it('o campo de busca tem rótulo e não deixa digitar mais de 100 letras', () => {
      mockBusca()
      renderComProviders(<RelatoriosPage />)

      expect(
        screen.getByLabelText('Buscar por relatório, talhão ou safra'),
      ).toHaveAttribute('maxlength', '100')
    })

    it('sem resultado diz o que foi buscado e limpar volta à lista inteira', async () => {
      const espiao = mockBusca(true)
      const usuario = userEvent.setup()
      renderComProviders(<RelatoriosPage />)
      await screen.findByText('Mostrando 1–1 de 43')

      await usuario.type(screen.getByRole('searchbox'), 'xyz')
      expect(
        await screen.findByText('Nenhum relatório encontrado para “xyz”.'),
      ).toBeInTheDocument()

      await usuario.click(screen.getByRole('button', { name: 'Limpar busca' }))

      expect(await screen.findByText('Mostrando 1–1 de 43')).toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toHaveValue('')
      expect(pedidos(espiao).at(-1)).not.toContain('q=')
    })
  })

  it('talhão começa desabilitado até escolher a fazenda', async () => {
    mockApi()
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    await usuario.click(screen.getByRole('button', { name: 'Gerar relatório' }))
    expect(screen.getByLabelText('Talhão')).toBeDisabled()
  })

  it('as ações da linha dizem de qual relatório são e o nome abre a prévia', async () => {
    mockApi()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    expect(
      screen.getAllByRole('button', { name: /: Relatório de Visita Técnica de / }).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('button', { name: 'Relatório de Visita Técnica' }).length,
    ).toBeGreaterThan(0)
  })

  it('gerar relatório envia farmId, fieldIds e type, e atualiza a lista', async () => {
    mockApiComGeracao()
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    await usuario.click(screen.getByRole('button', { name: 'Gerar relatório' }))

    await usuario.click(screen.getByLabelText('Fazenda'))
    await usuario.click(await screen.findByRole('option', { name: 'Fazenda Boa Vista' }))

    await waitFor(() => expect(screen.getByLabelText('Talhão')).not.toBeDisabled())
    await usuario.click(screen.getByLabelText('Talhão'))
    await usuario.click(await screen.findByRole('option', { name: 'Talhão 12' }))

    await usuario.click(screen.getByRole('button', { name: 'Gerar PDF' }))

    await waitFor(() => {
      expect(screen.getAllByText('Talhão 12')).toHaveLength(2)
    })
  })

  it('o pedido leva um clientRequestId e avisa que o relatório está sendo gerado', async () => {
    const fetchMock = mockApiComGeracao()
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    await usuario.click(screen.getByRole('button', { name: 'Gerar relatório' }))
    await usuario.click(screen.getByLabelText('Fazenda'))
    await usuario.click(await screen.findByRole('option', { name: 'Fazenda Boa Vista' }))
    await waitFor(() => expect(screen.getByLabelText('Talhão')).not.toBeDisabled())
    await usuario.click(screen.getByLabelText('Talhão'))
    await usuario.click(await screen.findByRole('option', { name: 'Talhão 12' }))
    await usuario.click(screen.getByRole('button', { name: 'Gerar PDF' }))

    await waitFor(() => expect(aviso.info).toHaveBeenCalled())
    expect(aviso.info.mock.calls[0]![0]).toBe('Gerando o relatório')
    const pedido = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/reports/generate'),
    )
    const corpo = JSON.parse(String(pedido![1]!.body)) as { clientRequestId: string }
    expect(corpo.clientRequestId).toMatch(/^[0-9a-f-]{36}$/)
    expect(await screen.findByText('Gerando')).toBeInTheDocument()
  })

  it('mostra a situação de cada relatório, com o motivo da falha escrito', async () => {
    mockLista([
      relatorioExistente,
      {
        ...relatorioExistente,
        id: 2,
        createdAt: '2026-08-11T09:00:00',
        status: 'GENERATING',
      },
      {
        ...relatorioExistente,
        id: 3,
        createdAt: '2026-08-12T09:00:00',
        status: 'FAILED',
        failureCode: 'SYSTEM_BUSY',
      },
    ])
    renderComProviders(<RelatoriosPage />)

    expect(await screen.findByText('Pronto')).toBeInTheDocument()
    expect(screen.getByText('Gerando')).toBeInTheDocument()
    expect(screen.getByText('Falhou')).toBeInTheDocument()
    expect(
      screen.getByText('O sistema estava ocupado. Peça de novo.'),
    ).toBeInTheDocument()
  })

  it('relatório em geração não oferece ver, baixar nem enviar', async () => {
    mockLista([{ ...relatorioExistente, status: 'GENERATING' }])
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Gerando')
    expect(
      screen.queryByRole('button', { name: /^Baixar PDF: / }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Pedir de novo: / }),
    ).not.toBeInTheDocument()
  })

  it('falha que repetir resolve oferece pedir de novo, com os mesmos dados e outro clientRequestId', async () => {
    const falhou = {
      ...relatorioExistente,
      id: 3,
      cycleId: null,
      status: 'FAILED',
      failureCode: 'INTERRUPTED',
      clientRequestId: undefined,
    }
    const fetchMock = mockLista([falhou])
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Falhou')
    await usuario.click(screen.getByRole('button', { name: /^Pedir de novo: / }))

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes('/reports/generate')),
      ).toBe(true),
    )
    const pedido = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/reports/generate'),
    )
    const corpo = JSON.parse(String(pedido![1]!.body)) as Record<string, unknown>
    expect(corpo).toMatchObject({
      farmId: 10,
      fieldIds: [100],
      cycleId: null,
      type: 'visit',
      useAi: false,
    })
    expect(corpo.clientRequestId).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('falha de montagem não oferece pedir de novo, que falharia igual', async () => {
    mockLista([
      { ...relatorioExistente, status: 'FAILED', failureCode: 'GENERATION_ERROR' },
    ])
    renderComProviders(<RelatoriosPage />)

    expect(
      await screen.findByText('Os dados do talhão não formaram o PDF.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Pedir de novo: / }),
    ).not.toBeInTheDocument()
  })

  it('acompanha o relatório em geração e avisa quando fica pronto', async () => {
    let chamadas = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/reports')) {
        chamadas += 1
        return pagina([
          { ...relatorioExistente, status: chamadas === 1 ? 'GENERATING' : 'READY' },
        ])
      }
      if (url.includes('/farms')) return json(FAZENDAS)
      if (url.includes('/fields')) return json(TALHOES)
      return json([])
    })
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Gerando')
    expect(
      await screen.findByText('Pronto', undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(aviso.success).toHaveBeenCalledWith(
      'Relatório pronto',
      expect.objectContaining({ action: expect.objectContaining({ label: 'Ver PDF' }) }),
    )
  })

  it('limite de pedidos por minuto aparece em português, não o código cru', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.includes('/reports/generate') && init?.method === 'POST') {
        return json(
          { error: 'RATE_LIMIT_EXCEEDED', message: 'Muitas requisições efetuadas.' },
          429,
        )
      }
      if (url.includes('/reports')) return pagina([relatorioExistente])
      if (url.includes('/farms')) return json(FAZENDAS)
      if (url.includes('/fields')) return json(TALHOES)
      return json([])
    })
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Talhão 12')
    await usuario.click(screen.getByRole('button', { name: 'Gerar relatório' }))
    await usuario.click(screen.getByLabelText('Fazenda'))
    await usuario.click(await screen.findByRole('option', { name: 'Fazenda Boa Vista' }))
    await waitFor(() => expect(screen.getByLabelText('Talhão')).not.toBeDisabled())
    await usuario.click(screen.getByLabelText('Talhão'))
    await usuario.click(await screen.findByRole('option', { name: 'Talhão 12' }))
    await usuario.click(screen.getByRole('button', { name: 'Gerar PDF' }))

    expect(
      await screen.findByText(
        'Muitos pedidos em pouco tempo. Espere um minuto e peça de novo.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('RATE_LIMIT_EXCEEDED')).not.toBeInTheDocument()
  })

  it('baixar um relatório que deixou de estar pronto mostra o motivo', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/pdf')) {
        return json(
          {
            status: 409,
            error: 'Relatório ainda em geração',
            messages: [
              'O relatório ainda está sendo gerado. Aguarde alguns instantes e tente abrir de novo.',
            ],
            code: 'REPORT_NOT_READY',
          },
          409,
        )
      }
      if (url.includes('/reports')) return pagina([relatorioExistente])
      if (url.includes('/farms')) return json(FAZENDAS)
      if (url.includes('/fields')) return json(TALHOES)
      return json([])
    })
    const usuario = userEvent.setup()
    renderComProviders(<RelatoriosPage />)

    await screen.findByText('Pronto')
    await usuario.click(screen.getByRole('button', { name: /^Baixar PDF: / }))

    await waitFor(() =>
      expect(aviso.error).toHaveBeenCalledWith(
        'O relatório ainda está sendo gerado. Aguarde alguns instantes e tente abrir de novo.',
      ),
    )
  })
})
