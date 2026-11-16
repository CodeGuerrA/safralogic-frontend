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

    const aba = await screen.findByRole('tab', { name: /Operações/ })
    await waitFor(() => expect(aba).toHaveTextContent('1'))
    expect(aba).not.toHaveTextContent('3')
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
