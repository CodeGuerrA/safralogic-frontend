import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { TalhaoDetalhePage } from './TalhaoDetalhePage'

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

const ATIVA = {
  id: 3,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
}
const ENCERRADA = {
  id: 2,
  fieldId: 100,
  name: 'Safra Milho 2025/26',
  culture: 'Milho',
  startDate: '2025-10-01',
  endDate: '2026-03-10',
  status: 'COMPLETED',
}
const ANTIGA = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2024/25',
  culture: 'Soja',
  startDate: '2024-10-01',
  endDate: '2025-03-01',
  status: 'COMPLETED',
}

const OPERACAO_DA_SAFRA = {
  id: 50,
  fieldId: 100,
  cycleId: '2',
  type: 'PLANTING',
  status: 'COMPLETED',
  date: '2025-10-08',
  time: '06:30:00',
}
const VISITA_DA_SAFRA = {
  id: 60,
  fieldId: 100,
  cycleId: 2,
  title: 'Visita de pré-colheita',
  date: '2026-02-10',
  horaInicio: '08:00:00',
  status: 'OPEN',
  diagnosticItems: [],
  fotos: [],
  createdAt: '2026-02-10T08:00:00',
  updatedAt: '2026-02-10T08:00:00',
}

function mockApi(ciclos: unknown[]) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input)
    if (/\/cycles\/2\/operations/.test(url)) return json({ content: [OPERACAO_DA_SAFRA] })
    if (/\/cycles\/2\/visits/.test(url)) return json({ content: [VISITA_DA_SAFRA] })
    if (/\/cycles\/\d+\/(operations|visits)/.test(url)) return json({ content: [] })
    if (url.endsWith('/result')) return json({})
    if (url.endsWith('/cycles/results')) return json([])
    if (url.includes('/cycles')) return json(ciclos)
    if (url.includes('/soil-analyses')) return json([])
    if (url.includes('/visits')) return json([])
    if (url.includes('/operations')) return json([])
    if (url.includes('/fields')) {
      return json([
        {
          id: 100,
          farmId: 10,
          identification: 'Talhão 12',
          area: 148.5,
          currentCrop: 'Soja',
          soilType: 'Latossolo',
        },
      ])
    }
    if (url.includes('/farms')) {
      return json([{ id: 10, producerId: 1, name: 'Fazenda Boa Vista', fieldCount: 1 }])
    }
    return json([])
  })
}

function renderComBusca(busca: string) {
  return renderComProviders(<TalhaoDetalhePage />, {
    initialEntries: [`/talhoes/100${busca}`],
    caminhoRota: '/talhoes/:id',
  })
}

describe('TalhaoDetalhePage: trocar de safra', () => {
  afterEach(() => vi.restoreAllMocks())

  it('abre na safra em andamento, com as ações de criar à mostra', async () => {
    mockApi([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('')

    const painel = await screen.findByRole('tabpanel')
    expect(await within(painel).findByRole('button', { name: /Agendar operação/ })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Safra' })).toHaveTextContent(
      'Safra Soja 2026/27, em andamento',
    )
    expect(screen.queryByText(/só leitura/)).not.toBeInTheDocument()
  })

  it('sem safra em andamento, abre na mais recente (encerrada) e escreve que é só leitura', async () => {
    mockApi([ANTIGA, ENCERRADA])
    renderComBusca('')

    expect(
      await screen.findByText('Safra encerrada em 10/03/2026: só leitura'),
    ).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Safra' })).toHaveTextContent(
      'Safra Milho 2025/26, encerrada',
    )
  })

  it('?safra= escolhe a safra encerrada: lista as operações dela, sem criar, editar nem excluir', async () => {
    const fetchMock = mockApi([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('?safra=2')

    expect(await screen.findByText('Plantio')).toBeInTheDocument()
    expect(screen.getByText('Safra encerrada em 10/03/2026: só leitura')).toBeInTheDocument()
    // Só a aba: a zona de cima da ficha é do talhão, não da safra.
    const painel = screen.getByRole('tabpanel')
    // A linha abre o detalhe (só leitura); o que não pode existir é ação de criar, editar ou excluir.
    expect(
      within(painel).queryByRole('button', { name: /Agendar|Registrar|Editar|Excluir|Finalizar|Reabrir/ }),
    ).not.toBeInTheDocument()
    expect(
      fetchMock.mock.calls.some(([url]) => /\/cycles\/2\/operations/.test(String(url))),
    ).toBe(true)
  })

  it('na aba de visitas da safra encerrada: lista as visitas dela, sem registrar; a janela só lê', async () => {
    const fetchMock = mockApi([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=visitas')

    const linha = await screen.findByText('Visita de pré-colheita')
    expect(screen.getByText('Safra encerrada em 10/03/2026: só leitura')).toBeInTheDocument()
    expect(
      within(screen.getByRole('tabpanel')).queryByRole('button', { name: /Registrar visita/ }),
    ).not.toBeInTheDocument()
    expect(
      fetchMock.mock.calls.some(([url]) => /\/cycles\/2\/visits/.test(String(url))),
    ).toBe(true)

    // A visita está "em andamento", mas a safra é encerrada: abrir não oferece Editar nem Finalizar.
    await userEvent.click(linha)
    const janela = await screen.findByRole('dialog', { name: 'Visita de pré-colheita' })
    expect(within(janela).queryByRole('button', { name: 'Editar visita' })).not.toBeInTheDocument()
    expect(within(janela).queryByRole('button', { name: 'Finalizar visita' })).not.toBeInTheDocument()
    expect(within(janela).getAllByRole('button', { name: 'Fechar' }).length).toBeGreaterThan(0)
  })

  it('?safra= de outro talhão ou inexistente cai na safra em andamento', async () => {
    mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=999')

    const painel = await screen.findByRole('tabpanel')
    expect(await within(painel).findByRole('button', { name: /Agendar operação/ })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Safra' })).toHaveTextContent('em andamento')
  })

  it('trocar no seletor muda a safra mostrada e grava ?safra= no endereço', async () => {
    const fetchMock = mockApi([ENCERRADA, ATIVA])
    renderComBusca('')
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('combobox', { name: 'Safra' }))
    await usuario.click(await screen.findByRole('option', { name: 'Safra Milho 2025/26, encerrada' }))

    await waitFor(() =>
      expect(screen.getByText('Safra encerrada em 10/03/2026: só leitura')).toBeInTheDocument(),
    )
    expect(
      within(screen.getByRole('tabpanel')).queryByRole('button', {
        name: /Agendar|Registrar|Editar|Excluir|Finalizar|Reabrir/,
      }),
    ).not.toBeInTheDocument()
    expect(
      fetchMock.mock.calls.some(([url]) => /\/cycles\/2\/operations/.test(String(url))),
    ).toBe(true)
  })

  it('na aba Safras, o resultado é o da safra escolhida', async () => {
    const fetchMock = mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=safras')

    expect(
      await screen.findByRole('region', { name: 'Resultado da safra Safra Milho 2025/26' }),
    ).toBeInTheDocument()
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith('/cycles/2/result')),
    ).toBe(true)
  })
})

/** Operações do talhão em safras diferentes e uma antiga, sem safra. */
const OP_ATIVA = { id: 70, fieldId: 100, cycleId: '3', type: 'SPRAYING', status: 'PENDING', date: '2026-11-20', time: '07:00:00' }
const OP_ENCERRADA = { id: 71, fieldId: 100, cycleId: '2', type: 'PLANTING', status: 'COMPLETED', date: '2025-10-08', time: '06:30:00' }
const OP_SEM_SAFRA = { id: 72, fieldId: 100, cycleId: null, type: 'LIMING', status: 'COMPLETED', date: '2023-05-02', time: '08:00:00' }
const OP_OUTRO_TALHAO = { id: 73, fieldId: 999, cycleId: '3', type: 'HARVESTING', status: 'PENDING', date: '2026-11-21', time: '07:00:00' }

function mockApiComOperacoes(ciclos: unknown[]) {
  const base = mockApi(ciclos).getMockImplementation()!
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (/\/operations\?size=/.test(url) && !/\/cycles\//.test(url)) {
      return json({ content: [OP_ATIVA, OP_ENCERRADA, OP_SEM_SAFRA, OP_OUTRO_TALHAO] })
    }
    if (/\/cycles\/2\/operations/.test(url)) return json({ content: [OP_ENCERRADA] })
    return base(input, init)
  })
}

describe('TalhaoDetalhePage: o seletor e as listas dizem a mesma coisa', () => {
  afterEach(() => vi.restoreAllMocks())

  it('com a safra em andamento escolhida, lista só o que é dela (não as de safras encerradas)', async () => {
    mockApiComOperacoes([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('')

    const painel = await screen.findByRole('tabpanel')
    expect(await within(painel).findByText('Pulverização')).toBeInTheDocument()
    expect(within(painel).queryByText('Plantio')).not.toBeInTheDocument()
    expect(within(painel).queryByText('Colheita')).not.toBeInTheDocument()
  })

  it('a contagem da aba é a da safra escolhida', async () => {
    mockApiComOperacoes([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('')

    // O esqueleto troca as abas pelas definitivas: busca de novo a cada volta.
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /Operações/ })).toHaveTextContent('1'),
    )
    expect(screen.getByRole('tab', { name: /Operações/ })).not.toHaveTextContent('3')
  })

  it('registro antigo, sem safra, fica num grupo "Sem safra" com o nome escrito, fora das safras', async () => {
    mockApiComOperacoes([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('')

    const grupo = await screen.findByRole('heading', { name: /Sem safra/ })
    const caixa = grupo.closest('div')!.parentElement!
    expect(within(caixa).getByText('Calagem')).toBeInTheDocument()
    expect(within(caixa).queryByText('Pulverização')).not.toBeInTheDocument()
  })

  it('o grupo "Sem safra" também aparece com uma safra encerrada escolhida, e só lê', async () => {
    mockApiComOperacoes([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('?safra=2')
    const usuario = userEvent.setup()

    const grupo = await screen.findByRole('heading', { name: /Sem safra/ })
    await usuario.click(within(grupo.closest('div')!.parentElement!).getByText('Calagem'))
    const janela = await screen.findByRole('dialog', { name: /Calagem/ })
    expect(within(janela).queryByRole('button', { name: /Excluir|Editar|Reabrir/ })).not.toBeInTheDocument()
  })

  it('operação da safra encerrada abre o detalhe, só para leitura', async () => {
    mockApiComOperacoes([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('?safra=2')
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByText('Plantio'))
    const janela = await screen.findByRole('dialog', { name: /Plantio/ })
    expect(within(janela).getByText(/só leitura/)).toBeInTheDocument()
    expect(within(janela).queryByRole('button', { name: /Excluir|Editar|Reabrir/ })).not.toBeInTheDocument()
    expect(within(janela).getAllByRole('button', { name: 'Fechar' }).length).toBeGreaterThan(0)
  })

  it('talhão sem nenhuma operação sem safra não mostra o grupo', async () => {
    mockApi([ENCERRADA, ATIVA])
    renderComBusca('')

    await screen.findByRole('tabpanel')
    await waitFor(() => expect(screen.getByRole('tab', { name: /Operações/ })).toBeInTheDocument())
    expect(screen.queryByRole('heading', { name: /Sem safra/ })).not.toBeInTheDocument()
  })
})

/** Um laudo em cada safra e um de antes de todas. */
const LAUDO_DA_ATIVA = { id: 81, fieldId: 100, fileName: 'laudo-2026-nov.pdf', objectKey: 'a', extractionStatus: 'REVIEWED', createdAt: '2026-11-02T10:00:00' }
const LAUDO_DA_ENCERRADA = { id: 82, fieldId: 100, fileName: 'laudo-2025-dez.pdf', objectKey: 'b', extractionStatus: 'REVIEWED', createdAt: '2025-12-02T10:00:00' }

function periodoVigor(label: string, start: string, end: string) {
  return {
    label,
    start,
    end,
    partial: false,
    scenesTotal: 1,
    scenesRead: 1,
    scenesFailed: 0,
    observations: [{ date: start, ndvi: 0.5, evi: 0.4, quality: 'CLEAR' }],
  }
}

function mockApiCompleta(ciclos: unknown[]) {
  const base = mockApi(ciclos).getMockImplementation()!
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.includes('/soil-analyses')) return json([LAUDO_DA_ATIVA, LAUDO_DA_ENCERRADA])
    if (url.includes('/ndvi/fields/100/series')) {
      const from = /from=([\d-]+)/.exec(url)?.[1] ?? '?'
      const to = /to=([\d-]+)/.exec(url)?.[1] ?? '?'
      return json({
        availability: 'AVAILABLE',
        reason: null,
        source: { name: 'Sentinel-2 L2A', resolutionMeters: 10 },
        current: periodoVigor('Período atual', from, to),
        previous: null,
        generatedAt: '2026-11-16T12:00:00Z',
      })
    }
    return base(input, init)
  })
}

describe('TalhaoDetalhePage: uma safra só para todas as abas', () => {
  afterEach(() => vi.restoreAllMocks())

  it('o seletor fica no topo da caixa das abas, acima da lista de abas, em toda aba', async () => {
    mockApi([ENCERRADA, ATIVA])
    for (const aba of ['operacoes', 'visitas', 'laudos', 'safras', 'vigor']) {
      const { unmount } = renderComBusca(`?aba=${aba}`)
      const seletor = await screen.findByRole('combobox', { name: 'Safra' })
      const abas = screen.getByRole('tablist', { name: 'Assuntos do talhão' })
      expect(
        seletor.compareDocumentPosition(abas) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
      unmount()
    }
  })

  it('o aviso de só leitura aparece uma vez só, em qualquer aba', async () => {
    mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=laudos')

    expect(await screen.findAllByText('Safra encerrada em 10/03/2026: só leitura')).toHaveLength(1)
  })

  it('Laudos: mostra só os do período da safra escolhida e a contagem acompanha', async () => {
    mockApiCompleta([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=laudos')

    expect(await screen.findByText('laudo-2025-dez.pdf')).toBeInTheDocument()
    expect(screen.queryByText('laudo-2026-nov.pdf')).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Laudos e cálculo/ })).toHaveTextContent('1')
  })

  it('Laudos: safra sem laudo diz em texto e oferece ver todos', async () => {
    mockApiCompleta([ANTIGA, ENCERRADA, ATIVA])
    renderComBusca('?safra=1&aba=laudos')
    const usuario = userEvent.setup()

    expect(await screen.findByText('Nenhum laudo no período desta safra')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Laudos e cálculo/ })).toHaveTextContent('0')
    await usuario.click(screen.getByRole('button', { name: 'Ver todos os laudos' }))
    expect(await screen.findByText('laudo-2025-dez.pdf')).toBeInTheDocument()
    expect(screen.getByText('laudo-2026-nov.pdf')).toBeInTheDocument()
  })

  it('Safras: a safra escolhida fica marcada na lista, em texto', async () => {
    mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=safras')

    const linha = (await screen.findAllByRole('row')).find((r) =>
      within(r).queryByText('Safra Milho 2025/26'),
    )!
    expect(within(linha).getByText('Em exibição')).toBeInTheDocument()
    const outra = screen.getAllByRole('row').find((r) => within(r).queryByText('Safra Soja 2026/27'))!
    expect(within(outra).queryByText('Em exibição')).not.toBeInTheDocument()
  })

  it('Vigor: o período do gráfico é o da safra escolhida, e o anterior é a safra anterior', async () => {
    const fetchMock = mockApiCompleta([ANTIGA, ENCERRADA, ATIVA])
    // O talhão precisa de ponto para o servidor ser consultado.
    const impl = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input)
      if (/\/fields(\?|$)/.test(url) && !url.includes('/fields/100/')) {
        return json([
          { id: 100, farmId: 10, identification: 'Talhão 12', area: 148.5, currentCrop: 'Soja', soilType: 'Latossolo', latitude: -13.4, longitude: -56 },
        ])
      }
      return impl(input, init)
    })
    renderComBusca('?safra=2&aba=vigor')

    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([u]) => String(u))
      expect(urls.some((u) => u.includes('/ndvi/fields/100/series?from=2025-10-01&to=2026-03-10'))).toBe(true)
      expect(urls.some((u) => u.includes('/ndvi/fields/100/series?from=2024-10-01&to=2025-03-01'))).toBe(true)
    })
    expect(await screen.findByText(/Anterior, Safra Soja 2024\/25/)).toBeInTheDocument()
    expect(screen.getByText(/Atual, Safra Milho 2025\/26/)).toBeInTheDocument()
  })

  it('Operações e Visitas seguem a safra encerrada escolhida', async () => {
    const fetchMock = mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=visitas')
    expect(await screen.findByText('Visita de pré-colheita')).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([u]) => /\/cycles\/2\/visits/.test(String(u)))).toBe(true)
  })

  it('trocar de aba mantém a safra escolhida e os outros parâmetros do endereço', async () => {
    mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=operacoes&q=teste')
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('tab', { name: /Laudos e cálculo/ }))
    expect(screen.getByRole('combobox', { name: 'Safra' })).toHaveTextContent('Safra Milho 2025/26')
    expect(screen.getByText('Safra encerrada em 10/03/2026: só leitura')).toBeInTheDocument()

    await usuario.click(screen.getByRole('tab', { name: /Visitas/ }))
    expect(screen.getByRole('combobox', { name: 'Safra' })).toHaveTextContent('Safra Milho 2025/26')
  })

  it('trocar a safra mantém a aba aberta', async () => {
    mockApiCompleta([ENCERRADA, ATIVA])
    renderComBusca('?aba=laudos')
    const usuario = userEvent.setup()

    expect(await screen.findByText('laudo-2026-nov.pdf')).toBeInTheDocument()
    await usuario.click(screen.getByRole('combobox', { name: 'Safra' }))
    await usuario.click(await screen.findByRole('option', { name: 'Safra Milho 2025/26, encerrada' }))

    expect(await screen.findByText('laudo-2025-dez.pdf')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Laudos e cálculo/ })).toHaveAttribute('data-state', 'active')
  })

  it('talhão sem safra nenhuma: sem seletor, e as abas mostram o talhão inteiro', async () => {
    mockApiCompleta([])
    renderComBusca('?aba=laudos')

    expect(await screen.findByText('laudo-2026-nov.pdf')).toBeInTheDocument()
    expect(screen.getByText('laudo-2025-dez.pdf')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Safra' })).not.toBeInTheDocument()
    expect(screen.queryByText(/só leitura/)).not.toBeInTheDocument()
  })
})

const ESCRITA = /Enviar laudo|Abrir calculadora|Excluir|Gerar diagnóstico|Encerrar safra|Iniciar safra|Lançar colheita|Corrigir colheita|Agendar|Registrar|Editar|Finalizar|Reabrir/

describe('TalhaoDetalhePage: safra encerrada é só leitura em todas as abas', () => {
  afterEach(() => vi.restoreAllMocks())

  it('Laudos: sem enviar, calculadora, excluir nem diagnóstico; abrir e baixar ficam. Em andamento, tudo volta', async () => {
    mockApiCompleta([ENCERRADA, ATIVA])
    const { unmount } = renderComBusca('?safra=2&aba=laudos')
    await screen.findByText('laudo-2025-dez.pdf')
    let painel = screen.getByRole('tabpanel')
    expect(within(painel).queryByRole('button', { name: ESCRITA })).not.toBeInTheDocument()
    expect(within(painel).queryByRole('link', { name: ESCRITA })).not.toBeInTheDocument()
    expect(within(painel).getByRole('button', { name: /Baixar/ })).toBeInTheDocument()
    unmount()

    renderComBusca('?safra=3&aba=laudos')
    await screen.findByText('laudo-2026-nov.pdf')
    painel = screen.getByRole('tabpanel')
    expect(within(painel).getByRole('button', { name: /Enviar laudo/ })).toBeInTheDocument()
    expect(within(painel).getByRole('link', { name: /Abrir calculadora/ })).toBeInTheDocument()
    expect(within(painel).getByRole('button', { name: /Excluir/ })).toBeInTheDocument()
    expect(within(painel).getByRole('button', { name: /Gerar diagnóstico/ })).toBeInTheDocument()
  })

  it('Safras: encerrada escolhida não tem encerrar nem colheita; em andamento tem', async () => {
    mockApi([ENCERRADA, ATIVA])
    const { unmount } = renderComBusca('?safra=2&aba=safras')
    await screen.findByRole('region', { name: 'Resultado da safra Safra Milho 2025/26' })
    let painel = screen.getByRole('tabpanel')
    expect(within(painel).queryByRole('button', { name: 'Encerrar safra' })).not.toBeInTheDocument()
    // Colheita da encerrada: nem na linha dela, nem no resultado. A da safra em andamento segue na linha dela.
    expect(within(painel).queryByRole('button', { name: /colheita: Safra Milho/ })).not.toBeInTheDocument()
    const resultado = screen.getByRole('region', { name: 'Resultado da safra Safra Milho 2025/26' })
    expect(within(resultado).queryByRole('button', { name: /colheita/ })).not.toBeInTheDocument()
    unmount()

    renderComBusca('?safra=3&aba=safras')
    await screen.findByRole('region', { name: 'Resultado da safra Safra Soja 2026/27' })
    painel = screen.getByRole('tabpanel')
    expect(within(painel).getByRole('button', { name: 'Encerrar safra' })).toBeInTheDocument()
    // A colheita se lança só no resultado (57482a6), que chega depois do cabeçalho: espera o carregamento.
    expect(await within(painel).findAllByRole('button', { name: /Lançar colheita/ })).toHaveLength(1)
  })

  it('Operações e Visitas: nada grava com a encerrada, nem dentro do detalhe', async () => {
    mockApi([ENCERRADA, ATIVA])
    const { unmount } = renderComBusca('?safra=2&aba=operacoes')
    await userEvent.click(await screen.findByText('Plantio'))
    const janela = await screen.findByRole('dialog', { name: /Plantio/ })
    expect(within(janela).queryByRole('button', { name: ESCRITA })).not.toBeInTheDocument()
    unmount()

    renderComBusca('?safra=2&aba=visitas')
    await userEvent.click(await screen.findByText('Visita de pré-colheita'))
    const visita = await screen.findByRole('dialog', { name: 'Visita de pré-colheita' })
    expect(within(visita).queryByRole('button', { name: ESCRITA })).not.toBeInTheDocument()
  })

  it('Vigor: só lê, sem nenhuma ação de gravar da safra', async () => {
    mockApiCompleta([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=vigor')
    await screen.findByRole('combobox', { name: 'Safra' })
    expect(
      within(screen.getByRole('tabpanel')).queryByRole('button', { name: /Encerrar|Lançar|Enviar laudo/ }),
    ).not.toBeInTheDocument()
  })

  it('o aviso de só leitura é um só e as ações do talhão continuam no cabeçalho', async () => {
    mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=2&aba=safras')
    expect(await screen.findAllByText(/só leitura/)).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Editar/ })).toBeInTheDocument()
  })

  it('Encerrar safra sem colheita lançada avisa e oferece lançar a colheita antes', async () => {
    mockApi([ENCERRADA, ATIVA])
    renderComBusca('?safra=3&aba=safras')
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('button', { name: 'Encerrar safra' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(
      within(dialogo).getByText(/A colheita ainda não foi lançada. Depois de encerrar, a safra fica só para leitura./),
    ).toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'Encerrar safra' })).toBeEnabled()

    await usuario.click(within(dialogo).getByRole('button', { name: 'Lançar colheita antes' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('Encerrar safra com colheita já lançada não traz o aviso', async () => {
    mockApi([ENCERRADA, { ...ATIVA, harvestedBags: 120 }])
    renderComBusca('?safra=3&aba=safras')

    await userEvent.click(await screen.findByRole('button', { name: 'Encerrar safra' }))
    const dialogo = await screen.findByRole('alertdialog')
    expect(within(dialogo).queryByText(/colheita ainda não foi lançada/)).not.toBeInTheDocument()
  })
})
