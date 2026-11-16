import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Ciclo, ResultadoDaSafra } from '@/api/tipos'
import { PainelCiclo } from './PainelCiclo'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const ativa: Ciclo = {
  id: 1,
  fieldId: 100,
  name: 'Safra Soja 2026/27',
  culture: 'Soja',
  startDate: '2026-10-01',
  endDate: null,
  status: 'ACTIVE',
}

const encerrada: Ciclo = {
  id: 2,
  fieldId: 100,
  name: 'Safra Milho 2025/26',
  culture: 'Milho',
  startDate: '2025-10-01',
  endDate: '2026-03-10',
  status: 'COMPLETED',
  harvestedBags: 9100,
  harvestedAreaHectares: null,
  salePricePerBag: 118.5,
}

/** Safra em andamento com colheita já lançada: a colheita só se corrige antes de encerrar. */
const colhida: Ciclo = { ...encerrada, status: 'ACTIVE', endDate: null }

const SEM_NUMEROS = {
  totalCost: null,
  operationsWithoutCost: 0,
  areaHectares: 148.5,
  harvestedBags: null,
  salePricePerBag: null,
  costPerHectare: null,
  productivityBagsPerHectare: null,
  costPerBag: null,
  grossRevenue: null,
  operationalProfit: null,
  profitabilityPercent: null,
  breakEvenBagsPerHectare: null,
  expectedSalePricePerBag: null,
  breakEvenPriceSource: null,
}

function resultado(base: Ciclo, extra: Partial<ResultadoDaSafra> = {}): ResultadoDaSafra {
  return {
    cycleId: base.id,
    name: base.name,
    culture: base.culture,
    startDate: base.startDate,
    endDate: base.endDate,
    status: base.status,
    ...SEM_NUMEROS,
    ...extra,
  }
}

interface Rotas {
  readonly ciclos: Ciclo[]
  readonly resultados?: Record<number, ResultadoDaSafra>
  readonly comparativo?: ResultadoDaSafra[]
  readonly colheita?: Response
}

function mockApi({ ciclos, resultados = {}, comparativo = [], colheita }: Rotas) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    const id = /\/cycles\/(\d+)\//.exec(url)?.[1]
    if (url.endsWith('/harvest') && init?.method === 'PUT') {
      return colheita ?? json({ ...encerrada, harvestedBags: 1 })
    }
    if (url.endsWith('/result')) return json(resultados[Number(id)] ?? resultado(ativa))
    if (url.endsWith('/cycles/results')) return json(comparativo)
    return json(ciclos)
  })
}

function renderPainel(selecionada: Ciclo | null) {
  return renderComProviders(
    <PainelCiclo
      talhaoId={100}
      culturaAtual="Soja"
      safraSelecionada={selecionada}
      emAba
    />,
  )
}

/** Resultado de uma safra com colheita e preço lançados: o cabeçalho oferece "Corrigir colheita". */
const COM_COLHEITA = {
  2: resultado(colhida, { totalCost: 1000, harvestedBags: 9100, salePricePerBag: 118.5 }),
}

describe('resultado da safra', () => {
  afterEach(() => vi.restoreAllMocks())

  it('sem colheita, diz o que falta uma vez só, com a ação, e os números ficam sem valor', async () => {
    mockApi({ ciclos: [ativa], resultados: { 1: resultado(ativa) } })
    renderPainel(ativa)

    const caixa = await screen.findByRole('region', {
      name: /Resultado da safra Safra Soja/,
    })
    expect(
      await within(caixa).findByText('Falta para fechar a conta'),
    ).toBeInTheDocument()
    expect(within(caixa).getAllByText('Lance a colheita e o preço da saca')).toHaveLength(
      1,
    )
    // Cada número sem base lê "não calculado", sem repetir o motivo em todas as linhas.
    expect(within(caixa).getAllByText('não calculado').length).toBeGreaterThanOrEqual(4)
    expect(within(caixa).queryByText('Lance a colheita para calcular')).toBeNull()
    expect(
      within(caixa).getByText('Conta pela Embrapa (Circular Técnica 102)'),
    ).toBeInTheDocument()
    // Sem colheita, a única ação de colheita é a da linha da pendência: o cabeçalho não tem botão.
    expect(within(caixa).getAllByRole('button', { name: /colheita/i })).toHaveLength(1)
    expect(
      within(caixa).getByRole('button', { name: 'Lançar colheita' }),
    ).toBeInTheDocument()
    expect(within(caixa).queryByRole('button', { name: 'Corrigir colheita' })).toBeNull()
  })

  it('diz sobre qual área o custo por hectare foi dividido: a colhida, quando lançada', async () => {
    const comArea: Ciclo = { ...colhida, harvestedAreaHectares: 100 }
    mockApi({
      ciclos: [comArea],
      resultados: {
        2: resultado(comArea, { totalCost: 170, costPerHectare: 1.7, areaHectares: 100 }),
      },
    })
    renderPainel(comArea)

    const caixa = await screen.findByRole('region', { name: /Resultado da safra/ })
    expect(await within(caixa).findByText('100 ha colhidos')).toBeInTheDocument()
    expect(within(caixa).getByText('Área da conta')).toBeInTheDocument()
  })

  it('sem colheita lançada, a área da conta é a do talhão', async () => {
    mockApi({
      ciclos: [ativa],
      resultados: {
        1: resultado(ativa, { totalCost: 170, costPerHectare: 1.14, areaHectares: 148.5 }),
      },
    })
    renderPainel(ativa)

    const caixa = await screen.findByRole('region', { name: /Resultado da safra/ })
    expect(await within(caixa).findByText('148,5 ha do talhão')).toBeInTheDocument()
  })

  it('com colheita e sem preço, a pendência pede o preço da saca', async () => {
    mockApi({
      ciclos: [ativa],
      resultados: {
        1: resultado(ativa, {
          totalCost: 60000,
          harvestedBags: 9000,
          productivityBagsPerHectare: 60.61,
        }),
      },
    })
    renderPainel(ativa)

    const caixa = await screen.findByRole('region', { name: /Resultado da safra/ })
    expect(await within(caixa).findByText('60,61 sc/ha')).toBeInTheDocument()
    expect(within(caixa).getByText('Informe o preço da saca')).toBeInTheDocument()
    expect(within(caixa).queryByText('Lance as sacas colhidas')).toBeNull()
    // Preço e sacas se informam no mesmo diálogo: uma ação só, a da linha.
    expect(
      within(caixa).getByRole('button', { name: 'Informar preço' }),
    ).toBeInTheDocument()
    expect(within(caixa).queryByRole('button', { name: 'Corrigir colheita' })).toBeNull()
    expect(within(caixa).queryByRole('button', { name: 'Lançar colheita' })).toBeNull()
  })

  it('mostra os números em pt-BR e a pendência de custo com a ação', async () => {
    mockApi({
      ciclos: [colhida],
      resultados: {
        2: resultado(colhida, {
          totalCost: 98400,
          operationsWithoutCost: 2,
          harvestedBags: 9100,
          salePricePerBag: 118.5,
          costPerHectare: 662.63,
          productivityBagsPerHectare: 61.28,
          costPerBag: 10.81,
          grossRevenue: 1078350,
          operationalProfit: 979950,
          profitabilityPercent: 90.87,
          breakEvenBagsPerHectare: 5.59,
        }),
      },
    })
    renderPainel(colhida)

    const caixa = await screen.findByRole('region', {
      name: /Resultado da safra Safra Milho/,
    })
    expect(
      await within(caixa).findByText('Informe o custo de 2 operações'),
    ).toBeInTheDocument()
    expect(
      within(caixa).getByRole('button', { name: 'Informar custo' }),
    ).toBeInTheDocument()
    const texto = caixa.textContent?.replace(/\s/g, ' ') ?? ''
    expect(texto).toContain('R$ 98.400,00')
    expect(texto).toContain('R$ 662,63/ha')
    expect(texto).toContain('61,28 sc/ha')
    // Lucratividade da Embrapa Soja (CT 102, fórmula 5): lucro operacional ÷ receita bruta.
    expect(texto).toContain('Lucratividade')
    expect(texto).not.toContain('Rentabilidade')
    expect(texto).toContain('90,87%')
    // Com colheita e preço lançados não há pendência de colheita: só o cabeçalho corrige.
    expect(within(caixa).getAllByRole('button', { name: /colheita/i })).toHaveLength(1)
    expect(
      within(caixa).getByRole('button', { name: 'Corrigir colheita' }),
    ).toBeInTheDocument()
  })

  it('uma operação sem custo fica no singular', async () => {
    mockApi({
      ciclos: [ativa],
      resultados: { 1: resultado(ativa, { operationsWithoutCost: 1 }) },
    })
    renderPainel(ativa)

    expect(await screen.findByText('Informe o custo de 1 operação')).toBeInTheDocument()
  })

  it('sem nada faltando, o bloco some', async () => {
    mockApi({
      ciclos: [ativa],
      resultados: {
        1: resultado(ativa, {
          totalCost: 98400,
          operationsWithoutCost: 0,
          harvestedBags: 9100,
          salePricePerBag: 118.5,
          costPerHectare: 662.63,
        }),
      },
    })
    renderPainel(ativa)

    const caixa = await screen.findByRole('region', { name: /Resultado da safra/ })
    expect(await within(caixa).findByText('Custo total')).toBeInTheDocument()
    expect(within(caixa).queryByText('Falta para fechar a conta')).toBeNull()
  })

  it('safra encerrada diz o que faltou, sem ação de editar', async () => {
    mockApi({
      ciclos: [encerrada],
      resultados: { 2: resultado(encerrada, { operationsWithoutCost: 3 }) },
    })
    renderPainel(encerrada)

    const caixa = await screen.findByRole('region', { name: /Resultado da safra/ })
    expect(
      await within(caixa).findByText('Informe o custo de 3 operações'),
    ).toBeInTheDocument()
    expect(within(caixa).queryByRole('button', { name: 'Informar custo' })).toBeNull()
    expect(
      within(caixa).getByText(/Safra encerrada: não dá mais para alterar/),
    ).toBeInTheDocument()
  })
})

describe('comparar safras', () => {
  afterEach(() => vi.restoreAllMocks())

  it('com duas safras, mostra a tabela com as colunas da comparação', async () => {
    mockApi({
      ciclos: [ativa, encerrada],
      comparativo: [
        resultado(ativa),
        resultado(encerrada, {
          productivityBagsPerHectare: 61.28,
          costPerHectare: 662.63,
          grossRevenue: 1078350,
        }),
      ],
    })
    renderPainel(ativa)

    const secao = await screen.findByRole('region', { name: 'Comparar safras' })
    for (const coluna of [
      'Safra',
      'Produtividade',
      'Custo/ha',
      'Custo/saca',
      'Receita',
      'Lucro',
    ]) {
      expect(
        await within(secao).findByRole('columnheader', { name: new RegExp(coluna) }),
      ).toBeInTheDocument()
    }
    expect(within(secao).getByText('61,28 sc/ha')).toBeInTheDocument()
  })

  it('com uma safra só, não pede nem mostra o comparativo', async () => {
    const fetchMock = mockApi({ ciclos: [ativa] })
    renderPainel(ativa)

    await screen.findByRole('region', { name: /Resultado da safra/ })
    expect(
      screen.queryByRole('region', { name: 'Comparar safras' }),
    ).not.toBeInTheDocument()
    expect(
      fetchMock.mock.calls.some(([url]) => String(url).endsWith('/cycles/results')),
    ).toBe(false)
  })
})

describe('colheita', () => {
  afterEach(() => vi.restoreAllMocks())

  async function abrirLancamento() {
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByRole('button', { name: 'Lançar colheita' }))
    return {
      usuario,
      janela: await screen.findByRole('dialog', { name: 'Lançar colheita' }),
    }
  }

  it('sem sacas, recusa o envio e escreve o erro no campo', async () => {
    const fetchMock = mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    expect(
      await within(janela).findByText('Informe as sacas colhidas.'),
    ).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false)
  })

  it('recusa área zero, preço negativo e mais de 2 casas', async () => {
    mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.type(within(janela).getByLabelText('Sacas colhidas'), '100,123')
    await usuario.type(within(janela).getByLabelText(/Área colhida/), '0')
    await usuario.type(within(janela).getByLabelText(/Preço da saca/), '-5')
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    expect(
      await within(janela).findByText('Use até 2 casas decimais.'),
    ).toBeInTheDocument()
    expect(
      within(janela).getByText('Digite uma área maior que zero, ou deixe vazio.'),
    ).toBeInTheDocument()
    expect(
      within(janela).getByText('Digite um preço maior que zero, ou deixe vazio.'),
    ).toBeInTheDocument()
  })

  it('a dica da área explica que vazio usa a área do talhão', async () => {
    mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { janela } = await abrirLancamento()

    expect(within(janela).getByText('Vazio usa a área do talhão.')).toBeInTheDocument()
    expect(
      within(janela).getByLabelText(/Área colhida \(ha\)/),
    ).toHaveAccessibleDescription('Vazio usa a área do talhão.')
  })

  it('envia só o que foi preenchido, com vírgula lida como decimal', async () => {
    const fetchMock = mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.type(within(janela).getByLabelText('Sacas colhidas'), '9100,5')
    await usuario.type(within(janela).getByLabelText(/Preço da saca/), '118,5')
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/cycles/1/harvest') && init?.method === 'PUT',
      )
      expect(chamada).toBeDefined()
      expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({
        harvestedBags: 9100.5,
        salePricePerBag: 118.5,
      })
    })
  })

  it('400 de área maior que o talhão: a mensagem do servidor fica no campo da área', async () => {
    mockApi({
      ciclos: [ativa],
      colheita: json(
        {
          status: 400,
          code: 'CYCLE_HARVEST_AREA_EXCEEDS_FIELD',
          messages: ['A área colhida não pode passar da área do talhão (148,5 ha).'],
        },
        400,
      ),
    })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.type(within(janela).getByLabelText('Sacas colhidas'), '9000')
    await usuario.type(within(janela).getByLabelText(/Área colhida/), '200')
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    const mensagem = await within(janela).findByText(
      'A área colhida não pode passar da área do talhão (148,5 ha).',
    )
    expect(mensagem).toHaveAttribute('id', 'erro-colheita-area')
    expect(within(janela).getByLabelText(/Área colhida/)).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    // O diálogo segue aberto para corrigir.
    expect(screen.getByRole('dialog', { name: 'Lançar colheita' })).toBeInTheDocument()
  })

  it('safra com colheita abre como "Corrigir colheita", já preenchida', async () => {
    mockApi({ ciclos: [colhida], resultados: COM_COLHEITA })
    renderPainel(colhida)
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('button', { name: 'Corrigir colheita' }))
    const janela = await screen.findByRole('dialog', { name: 'Corrigir colheita' })

    expect(within(janela).getByLabelText('Sacas colhidas')).toHaveValue('9100,00')
    expect(within(janela).getByLabelText(/Preço da saca/)).toHaveValue('118,50')
    expect(within(janela).getByLabelText(/Área colhida/)).toHaveValue('')
  })

  it('corrigir sem mexer em nada reenvia os mesmos valores (o campo lê o que ele mesmo escreveu)', async () => {
    const fetchMock = mockApi({ ciclos: [colhida], resultados: COM_COLHEITA })
    renderPainel(colhida)
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('button', { name: 'Corrigir colheita' }))
    const janela = await screen.findByRole('dialog', { name: 'Corrigir colheita' })
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/cycles/2/harvest') && init?.method === 'PUT',
      )
      expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({
        harvestedBags: 9100,
        salePricePerBag: 118.5,
      })
    })
  })

  it('"9.100" é milhar: grava 9100 sacas, não 9,1', async () => {
    const fetchMock = mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.type(within(janela).getByLabelText('Sacas colhidas'), '9.100')
    await usuario.type(within(janela).getByLabelText(/Preço da saca/), '1.118,50')
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/cycles/1/harvest') && init?.method === 'PUT',
      )
      expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({
        harvestedBags: 9100,
        salePricePerBag: 1118.5,
      })
    })
  })

  it('a área aceita 4 casas, como o servidor, e envia sem arredondar', async () => {
    const fetchMock = mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.type(within(janela).getByLabelText('Sacas colhidas'), '500')
    await usuario.type(within(janela).getByLabelText(/Área colhida/), '12,3456')
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/cycles/1/harvest') && init?.method === 'PUT',
      )
      expect(JSON.parse(String(chamada?.[1]?.body))).toEqual({
        harvestedBags: 500,
        harvestedAreaHectares: 12.3456,
      })
    })
  })

  it('a área com 5 casas e as sacas com dígitos demais são recusadas antes de enviar', async () => {
    const fetchMock = mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.type(within(janela).getByLabelText('Sacas colhidas'), '12345678901')
    await usuario.type(within(janela).getByLabelText(/Área colhida/), '1,23456')
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    expect(
      await within(janela).findByText('Use até 4 casas decimais.'),
    ).toBeInTheDocument()
    expect(
      within(janela).getByText('Use até 10 dígitos antes da vírgula.'),
    ).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false)
  })

  it('erro de validação anuncia como alerta e leva o foco ao primeiro campo com erro', async () => {
    mockApi({ ciclos: [ativa] })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    expect(await within(janela).findByRole('alert')).toHaveTextContent(
      'Informe as sacas colhidas.',
    )
    expect(within(janela).getByLabelText('Sacas colhidas')).toHaveFocus()
  })

  it('400 sem o código da área (outra validação do servidor) não vai para o campo da área', async () => {
    mockApi({
      ciclos: [ativa],
      colheita: json(
        {
          status: 400,
          code: 'VALIDATION_ERROR',
          messages: ['As sacas devem ter até 10 dígitos.'],
        },
        400,
      ),
    })
    renderPainel(ativa)
    const { usuario, janela } = await abrirLancamento()

    await usuario.type(within(janela).getByLabelText('Sacas colhidas'), '500')
    await usuario.click(within(janela).getByRole('button', { name: 'Salvar colheita' }))

    const mensagem = await within(janela).findByText('As sacas devem ter até 10 dígitos.')
    expect(mensagem).not.toHaveAttribute('id', 'erro-colheita-area')
    expect(within(janela).getByLabelText(/Área colhida/)).not.toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('safra com área de 4 casas abre mostrando a área inteira, sem arredondar', async () => {
    const comArea = { ...colhida, harvestedAreaHectares: 12.3456 }
    mockApi({ ciclos: [comArea], resultados: COM_COLHEITA })
    renderPainel(comArea)
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('button', { name: 'Corrigir colheita' }))
    const janela = await screen.findByRole('dialog', { name: 'Corrigir colheita' })

    expect(within(janela).getByLabelText(/Área colhida/)).toHaveValue('12,3456')
  })
})
