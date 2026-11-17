import { afterEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { renderComProviders } from '@/test/render'
import type { Alerta } from '@/api/tipos'
import { AlertasPage } from '@/pages/AlertasPage'
import { BotaoAlertas } from './BotaoAlertas'
import {
  agruparAlertas,
  destinoDoAlerta,
  detalheDoAlerta,
  resumoDoGrupo,
  textoNaoLidos,
} from './tipoDeAlerta'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function alerta(extra: Partial<Alerta> = {}): Alerta {
  return {
    id: 1,
    type: 'OVERDUE_OPERATION',
    severity: 'HIGH',
    message:
      'A operação de pulverização no talhão Talhão 12 estava marcada para 10/11/2026.',
    farmId: 10,
    farmName: 'Fazenda Boa Vista',
    fieldId: 100,
    fieldName: 'Talhão 12',
    operationId: 900,
    referenceDate: '2026-11-10',
    daysLate: 6,
    read: false,
    resolved: false,
    readAt: null,
    resolvedAt: null,
    createdAt: '2026-11-16T06:00:00',
    ...extra,
  }
}

function pagina(content: Alerta[], total = content.length, numero = 0, totalPaginas = 1) {
  return {
    content,
    page: { size: 20, number: numero, totalElements: total, totalPages: totalPaginas },
  }
}

interface Estado {
  lista: Alerta[]
  naoLidos: number
  falhaNaLista?: boolean
  /** Respostas por número de página (a partir de 0); sem entrada, vale `lista`. */
  porPagina?: Record<number, ReturnType<typeof pagina>>
  /** Faz marcar como lido falhar (500). */
  falhaAoLer?: boolean
  /** A contagem devolvida em cada consulta, na ordem; a última vale daí em diante. */
  contagens?: number[]
}

function mockApi(estado: Estado) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    const metodo = init?.method ?? 'GET'
    if (url.includes('/alerts/unread-count')) {
      const fila = estado.contagens
      return json({
        count: fila && fila.length > 1 ? fila.shift() : (fila?.[0] ?? estado.naoLidos),
      })
    }
    if (url.includes('/alerts/read-all')) {
      estado.naoLidos = 0
      estado.lista = estado.lista.map((a) => ({ ...a, read: true }))
      return json({ updated: 2 })
    }
    if (/\/alerts\/\d+\/read/.test(url) && metodo === 'PUT') {
      return estado.falhaAoLer
        ? json({ message: 'erro' }, 500)
        : json(alerta({ read: true }))
    }
    if (url.includes('/alerts')) {
      if (estado.falhaNaLista) return json({ message: 'erro' }, 500)
      const numero = Number(/[?&]page=(\d+)/.exec(url)?.[1] ?? 0)
      return json(estado.porPagina?.[numero] ?? pagina(estado.lista))
    }
    return json([])
  })
}

afterEach(() => vi.restoreAllMocks())

describe('tipoDeAlerta', () => {
  it('textoNaoLidos fala em palavras, no singular e no plural', () => {
    expect(textoNaoLidos(0)).toBe('nenhum alerta não lido')
    expect(textoNaoLidos(1)).toBe('1 alerta não lido')
    expect(textoNaoLidos(3)).toBe('3 alertas não lidos')
  })

  it('o destino é o talhão, na aba da operação ou na dos laudos; sem talhão não há destino', () => {
    expect(destinoDoAlerta(alerta())).toBe('/talhoes/100?aba=operacoes')
    expect(destinoDoAlerta(alerta({ type: 'WEATHER_RISK' }))).toBe(
      '/talhoes/100?aba=operacoes',
    )
    expect(destinoDoAlerta(alerta({ type: 'SOIL_REPORT_EXPIRED' }))).toBe(
      '/talhoes/100?aba=laudos',
    )
    expect(destinoDoAlerta(alerta({ fieldId: null }))).toBeNull()
  })
})

describe('detalheDoAlerta e agruparAlertas', () => {
  it('a segunda linha traz o dado que decide, sem repetir o que a primeira disse', () => {
    expect(detalheDoAlerta(alerta())).toBe('6 dias de atraso, Fazenda Boa Vista')
    expect(detalheDoAlerta(alerta({ daysLate: 1 }))).toBe(
      '1 dia de atraso, Fazenda Boa Vista',
    )
    expect(
      detalheDoAlerta(
        alerta({ type: 'SOIL_REPORT_EXPIRED', daysLate: null, operationId: null }),
      ),
    ).toBe('Laudo de 10/11/2026, Fazenda Boa Vista')
    expect(
      detalheDoAlerta(
        alerta({ type: 'WEATHER_RISK', daysLate: null, message: 'Chuva prevista.' }),
      ),
    ).toBe('Chuva prevista')
    expect(detalheDoAlerta(alerta({ farmName: null }))).toBe('6 dias de atraso')
  })

  it('agrupa só a partir de 3 do mesmo tipo e mantém a ordem do servidor', () => {
    const lista = [
      alerta({ id: 1 }),
      alerta({ id: 2, type: 'WEATHER_RISK' }),
      alerta({ id: 3 }),
      alerta({ id: 4 }),
    ]
    const entradas = agruparAlertas(lista)
    expect(entradas.map((e) => e.tipo)).toEqual(['grupo', 'alerta'])
    expect(entradas[0]).toMatchObject({ tipo: 'grupo', tipoAlerta: 'OVERDUE_OPERATION' })
    expect(entradas[1]).toMatchObject({ tipo: 'alerta', alerta: { id: 2 } })
    expect(agruparAlertas(lista.slice(0, 3)).map((e) => e.tipo)).toEqual([
      'alerta',
      'alerta',
      'alerta',
    ])
  })

  it('o resumo do grupo diz onde, quantos faltam ler e se algum é urgente', () => {
    const resumo = resumoDoGrupo([
      alerta({ id: 1, fieldName: 'Talhão 01' }),
      alerta({ id: 2, fieldName: 'Talhão 02', read: true, severity: 'MEDIUM' }),
      alerta({ id: 3, fieldName: 'Talhão 03', severity: 'MEDIUM' }),
    ])
    expect(resumo).toEqual({
      nomes: ['Talhão 01', 'Talhão 02'],
      restantes: 1,
      naoLidos: 2,
      urgente: true,
    })
  })
})

describe('BotaoAlertas', () => {
  it('diz o número de não lidos em texto, e não só com a bolinha', async () => {
    mockApi({ lista: [alerta()], naoLidos: 3 })
    renderComProviders(<BotaoAlertas onde="lateral" />)

    expect(await screen.findByText('3 alertas não lidos')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Alertas.*3 alertas não lidos/ }),
    ).toBeInTheDocument()
  })

  it('sem não lidos, o nome acessível diz "nenhum alerta não lido" e não há bolinha', async () => {
    mockApi({ lista: [], naoLidos: 0 })
    renderComProviders(<BotaoAlertas onde="topo" />)

    expect(
      await screen.findByRole('button', { name: /nenhum alerta não lido/ }),
    ).toBeInTheDocument()
  })

  it('abre o painel com uma linha por alerta: o que e onde, o dado que decide e a situação em texto', async () => {
    mockApi({
      lista: [
        alerta(),
        alerta({
          id: 2,
          type: 'SOIL_REPORT_EXPIRED',
          severity: 'MEDIUM',
          operationId: null,
          daysLate: null,
          read: true,
          readAt: '2026-11-16T07:00:00',
        }),
      ],
      naoLidos: 1,
    })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    const painel = await screen.findByRole('dialog')
    const operacao = await within(painel).findByRole('link', {
      name: /Operação atrasada, Talhão 12/,
    })
    expect(operacao).toHaveAttribute('href', '/talhoes/100?aba=operacoes')
    expect(
      within(operacao).getByText('6 dias de atraso, Fazenda Boa Vista'),
    ).toBeInTheDocument()
    expect(within(operacao).getByText('Urgente')).toBeInTheDocument()
    expect(within(operacao).getByText('Não lido,')).toBeInTheDocument()
    const laudo = within(painel).getByRole('link', {
      name: /Laudo de solo vencido, Talhão 12/,
    })
    expect(laudo).toHaveAttribute('href', '/talhoes/100?aba=laudos')
    expect(within(laudo).getByText('Atenção')).toBeInTheDocument()
    expect(within(painel).queryByText('Novo')).not.toBeInTheDocument()
    // a linha inteira é a ação: nenhum botão repetido por alerta
    expect(
      within(painel).queryByRole('button', { name: 'Marcar como lido' }),
    ).not.toBeInTheDocument()
    expect(
      within(painel).queryByRole('link', { name: 'Abrir operação' }),
    ).not.toBeInTheDocument()
    expect(
      within(painel).getByRole('link', { name: 'Ver todos os alertas' }),
    ).toHaveAttribute('href', '/alertas')
    expect(within(painel).getByText('1 não lido')).toBeInTheDocument()
  })

  it('o plantio fora da janela do ZARC tem nome próprio, e um tipo desconhecido não derruba o painel', async () => {
    mockApi({
      lista: [
        alerta({
          type: 'ZARC_PLANTING_OUT_OF_WINDOW',
          severity: 'MEDIUM',
          // Como o servidor manda: campo nulo some do JSON.
          daysLate: undefined,
          referenceDate: '2026-09-25',
        }),
        // Tipo novo do servidor que o front ainda não conhece: a lista continua de pé.
        alerta({ id: 2, type: 'NOVO_TIPO' as Alerta['type'], daysLate: null }),
      ],
      naoLidos: 2,
    })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    const painel = await screen.findByRole('dialog')
    const zarc = await within(painel).findByRole('link', {
      name: /Plantio fora da janela do ZARC, Talhão 12/,
    })
    expect(zarc).toHaveAttribute('href', '/talhoes/100?aba=operacoes')
    expect(
      within(zarc).getByText('Plantio em 25/09/2026, Fazenda Boa Vista'),
    ).toBeInTheDocument()
    expect(within(painel).getByRole('link', { name: /lido,\s*Alerta, Talhão 12/ })).toBeInTheDocument()
  })

  it('tocar no alerta abre o lugar dele, marca como lido uma vez e fecha o painel', async () => {
    const chamadas = mockApi({ lista: [alerta({ id: 7 })], naoLidos: 1 })
    renderComProviders(
      <Routes>
        <Route path="/" element={<BotaoAlertas onde="topo" />} />
        <Route path="/talhoes/:id" element={<p>ficha do talhão</p>} />
      </Routes>,
    )
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    await userEvent.click(
      await screen.findByRole('link', { name: /Operação atrasada, Talhão 12/ }),
    )

    expect(await screen.findByText('ficha do talhão')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      chamadas.mock.calls.filter(
        ([u, i]) => String(u).includes('/alerts/7/read') && i?.method === 'PUT',
      ),
    ).toHaveLength(1)
  })

  it('alerta sem talhão (excluído) vira um botão que só marca como lido', async () => {
    const chamadas = mockApi({
      lista: [alerta({ id: 8, fieldId: null, fieldName: null })],
      naoLidos: 1,
    })
    renderComProviders(<BotaoAlertas onde="topo" />)
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    await userEvent.click(
      await screen.findByRole('button', { name: /Operação atrasada, Talhão excluído/ }),
    )

    await waitFor(() =>
      expect(
        chamadas.mock.calls.some(
          ([u, i]) => String(u).includes('/alerts/8/read') && i?.method === 'PUT',
        ),
      ).toBe(true),
    )
  })

  it('3 alertas do mesmo tipo viram um grupo que abre ao toque, com o estado em aria-expanded', async () => {
    mockApi({
      lista: [
        alerta({ id: 1, fieldName: 'Talhão 01' }),
        alerta({ id: 2, fieldName: 'Talhão 02' }),
        alerta({ id: 3, fieldName: 'Talhão 03' }),
        alerta({
          id: 4,
          type: 'WEATHER_RISK',
          severity: 'MEDIUM',
          daysLate: null,
          message: 'Chuva forte prevista.',
        }),
      ],
      naoLidos: 4,
    })
    renderComProviders(<BotaoAlertas onde="topo" />)
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    const grupo = await screen.findByRole('button', { name: /3 operações atrasadas/ })
    expect(grupo).toHaveAttribute('aria-expanded', 'false')
    // cada nome é uma peça que não se parte; a linha lida junta diz "Talhão 01, Talhão 02 e mais 1"
    expect(
      within(grupo).getByText('Talhão 01').parentElement?.parentElement,
    ).toHaveTextContent('Talhão 01, Talhão 02 e mais 1')
    expect(within(grupo).getByText('3 não lidos')).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Operação atrasada, Talhão 01/ }),
    ).not.toBeInTheDocument()
    // o tipo com um alerta só continua em linha solta
    expect(
      screen.getByRole('link', { name: /Risco climático, Talhão 12/ }),
    ).toBeInTheDocument()

    await userEvent.click(grupo)

    expect(grupo).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('link', { name: /Operação atrasada, Talhão 01/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Operação atrasada, Talhão 03/ }),
    ).toBeInTheDocument()
  })

  it('12 alertas de tipos misturados cabem numa lista só, com nome de talhão comprido', async () => {
    const comprido =
      'Talhão da encosta norte junto ao córrego da Fazenda Santa Clara do Oeste'
    const lista = Array.from({ length: 12 }, (_, i) =>
      alerta({
        id: i + 1,
        type: i % 2 === 0 ? 'OVERDUE_OPERATION' : 'WEATHER_RISK',
        fieldName: i === 0 ? comprido : `Talhão ${i + 1}`,
      }),
    )
    mockApi({ lista, naoLidos: 12 })
    renderComProviders(<BotaoAlertas onde="topo" />)
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    const painel = await screen.findByRole('dialog')
    expect(
      await within(painel).findByRole('button', { name: /6 operações atrasadas/ }),
    ).toBeInTheDocument()
    expect(
      within(painel).getByRole('button', { name: /6 riscos climáticos/ }),
    ).toBeInTheDocument()
    expect(within(painel).getByText('12 não lidos')).toBeInTheDocument()
  })

  it('estado vazio diz "Nenhum alerta"', async () => {
    mockApi({ lista: [], naoLidos: 0 })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    expect(await screen.findByText('Nenhum alerta')).toBeInTheDocument()
  })

  it('erro na lista mostra o próximo passo (tentar de novo)', async () => {
    mockApi({ lista: [], naoLidos: 0, falhaNaLista: true })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    expect(
      await screen.findByText('Não foi possível carregar os alertas'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tentar de novo/ })).toBeInTheDocument()
  })

  it('"Marcar todos como lidos" chama o servidor e fica desligado sem não lidos', async () => {
    const chamadas = mockApi({ lista: [alerta()], naoLidos: 2 })
    renderComProviders(<BotaoAlertas onde="topo" />)
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    const botao = await screen.findByRole('button', { name: 'Marcar todos como lidos' })
    await waitFor(() => expect(botao).toBeEnabled())
    await userEvent.click(botao)

    await waitFor(() =>
      expect(
        chamadas.mock.calls.some(
          ([u, i]) => String(u).includes('/alerts/read-all') && i?.method === 'PUT',
        ),
      ).toBe(true),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Marcar todos como lidos' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('"Marcar todos como lidos" deixa o efeito inconfundível: confirma em texto, zera o contador e tira o destaque', async () => {
    mockApi({
      lista: [alerta({ id: 1 }), alerta({ id: 2, fieldName: 'Talhão 13' })],
      naoLidos: 2,
    })
    renderComProviders(<BotaoAlertas onde="topo" />)
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))
    const painel = await screen.findByRole('dialog')
    expect(await within(painel).findByText('2 não lidos')).toBeInTheDocument()
    expect(within(painel).getAllByText('Não lido,', { exact: false })).toHaveLength(2)

    await userEvent.click(
      await within(painel).findByRole('button', { name: 'Marcar todos como lidos' }),
    )

    // o mock devolve { updated: 2 }: a confirmação diz o número que o servidor marcou
    expect(
      await within(painel).findByText('2 alertas marcados como lidos'),
    ).toBeInTheDocument()
    expect(within(painel).getByRole('status')).toHaveTextContent(
      '2 alertas marcados como lidos',
    )
    expect(
      within(painel).queryByText('Não lido,', { exact: false }),
    ).not.toBeInTheDocument()
    expect(within(painel).queryByText(/não lidos?$/)).not.toBeInTheDocument()
    // o botão some (não fica desligado) e o foco vai ao aviso, para o teclado não cair no corpo da página
    expect(
      within(painel).queryByRole('button', { name: 'Marcar todos como lidos' }),
    ).not.toBeInTheDocument()
    expect(within(painel).getByRole('status')).toHaveFocus()
    // e depois que o servidor confirma, o texto não volta a "não lidos"
    await waitFor(() =>
      expect(within(painel).getByRole('status')).toHaveTextContent('marcados como lidos'),
    )
  })

  it('mostra os dias de atraso contados pelo servidor, só no alerta de atraso', async () => {
    mockApi({
      lista: [
        alerta({ daysLate: 1 }),
        alerta({ id: 2, type: 'WEATHER_RISK', severity: 'MEDIUM', daysLate: null }),
      ],
      naoLidos: 2,
    })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    const painel = await screen.findByRole('dialog')
    expect(
      await within(painel).findByText('1 dia de atraso, Fazenda Boa Vista'),
    ).toBeInTheDocument()
    expect(within(painel).queryAllByText(/de atraso/)).toHaveLength(1)
  })

  it('a lista que chega confere a contagem de novo, sem esperar o minuto do sino', async () => {
    const chamadas = mockApi({ lista: [alerta()], naoLidos: 1, contagens: [0, 1] })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    await waitFor(() =>
      expect(
        chamadas.mock.calls.filter(([u]) => String(u).includes('/alerts/unread-count'))
          .length,
      ).toBeGreaterThan(1),
    )
    expect(await screen.findByText(/1 alerta não lido/)).toBeInTheDocument()
  })

  it('"Marcar todos como lidos" liga quando a lista traz não lido, mesmo com a contagem atrasada em zero', async () => {
    mockApi({ lista: [alerta()], naoLidos: 0 })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Marcar todos como lidos' }),
      ).toBeEnabled(),
    )
  })

  it('falha ao marcar como lido avisa com uma mensagem de erro', async () => {
    mockApi({ lista: [alerta({ id: 7 })], naoLidos: 1, falhaAoLer: true })
    const aviso = vi.spyOn(toast, 'error').mockReturnValue('x')
    renderComProviders(<BotaoAlertas onde="topo" />)
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    await userEvent.click(
      await screen.findByRole('link', { name: /Operação atrasada, Talhão 12/ }),
    )

    await waitFor(() =>
      expect(aviso).toHaveBeenCalledWith(
        'Não foi possível marcar como lido',
        expect.anything(),
      ),
    )
  })
})

describe('AlertasPage', () => {
  function renderizar() {
    return renderComProviders(
      <Routes>
        <Route path="/alertas" element={<AlertasPage />} />
        <Route path="/talhoes/:id" element={<p>ficha do talhão</p>} />
      </Routes>,
      { initialEntries: ['/alertas'] },
    )
  }

  it('lista os alertas com o total escrito e sem linha embaixo do título', async () => {
    mockApi({
      lista: [alerta(), alerta({ id: 2, type: 'WEATHER_RISK', severity: 'MEDIUM' })],
      naoLidos: 2,
    })
    renderizar()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Alertas' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('link', { name: /Operação atrasada, Talhão 12/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Risco climático, Talhão 12/ }),
    ).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 a 2 de 2')).toBeInTheDocument()
  })

  it('o histórico liga e desliga pelo interruptor e pede includeResolved ao servidor', async () => {
    const chamadas = mockApi({ lista: [alerta()], naoLidos: 1 })
    renderizar()
    await screen.findByRole('link', { name: /Operação atrasada/ })

    await userEvent.click(
      screen.getByRole('switch', { name: 'Mostrar também os já resolvidos' }),
    )

    await waitFor(() =>
      expect(
        chamadas.mock.calls.some(([u]) => String(u).includes('includeResolved=true')),
      ).toBe(true),
    )
  })

  it('abrir o alerta marca como lido e leva ao talhão', async () => {
    const chamadas = mockApi({ lista: [alerta({ id: 5 })], naoLidos: 1 })
    renderizar()

    await userEvent.click(
      await screen.findByRole('link', { name: /Operação atrasada, Talhão 12/ }),
    )

    expect(await screen.findByText('ficha do talhão')).toBeInTheDocument()
    // marca uma vez só: quem navega é o Link, a página não navega de novo
    expect(
      chamadas.mock.calls.filter(
        ([u, i]) => String(u).includes('/alerts/5/read') && i?.method === 'PUT',
      ),
    ).toHaveLength(1)
  })

  it('o total encolheu e a página pedida deixou de existir: volta para a última página que existe', async () => {
    const chamadas = mockApi({
      lista: [alerta()],
      naoLidos: 1,
      porPagina: {
        0: pagina([alerta()], 21, 0, 2),
        // a página 1 sumiu (alertas resolvidos entre uma consulta e outra): vazia, e o total já cabe em uma
        1: pagina([], 1, 1, 1),
      },
    })
    renderizar()
    await screen.findByRole('link', { name: /Operação atrasada/ })

    await userEvent.click(screen.getByRole('button', { name: /Próxima/ }))

    await waitFor(() => {
      const paginasPedidas = chamadas.mock.calls
        .map(([u]) => /[?&]page=(\d+)/.exec(String(u))?.[1])
        .filter((n): n is string => n !== undefined)
      expect(paginasPedidas.slice(-1)[0]).toBe('0')
    })
    expect(
      await screen.findByRole('link', { name: /Operação atrasada/ }),
    ).toBeInTheDocument()
  })

  it('sem alertas, diz "Nenhum alerta" e explica onde ver os resolvidos', async () => {
    mockApi({ lista: [], naoLidos: 0 })
    renderizar()

    expect(await screen.findByText('Nenhum alerta')).toBeInTheDocument()
  })
})
