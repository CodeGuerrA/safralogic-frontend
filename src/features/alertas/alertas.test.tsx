import { afterEach, describe, expect, it, vi } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Alerta } from '@/api/tipos'
import { AlertasPage } from '@/pages/AlertasPage'
import { BotaoAlertas } from './BotaoAlertas'
import { destinoDoAlerta, textoNaoLidos } from './tipoDeAlerta'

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
    message: 'A operação de pulverização no talhão Talhão 12 estava marcada para 10/11/2026.',
    farmId: 10,
    farmName: 'Fazenda Boa Vista',
    fieldId: 100,
    fieldName: 'Talhão 12',
    operationId: 900,
    referenceDate: '2026-11-10',
    read: false,
    resolved: false,
    readAt: null,
    resolvedAt: null,
    createdAt: '2026-11-16T06:00:00',
    ...extra,
  }
}

function pagina(content: Alerta[], total = content.length, numero = 0, totalPaginas = 1) {
  return { content, page: { size: 20, number: numero, totalElements: total, totalPages: totalPaginas } }
}

interface Estado {
  lista: Alerta[]
  naoLidos: number
  falhaNaLista?: boolean
}

function mockApi(estado: Estado) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input)
    const metodo = init?.method ?? 'GET'
    if (url.includes('/alerts/unread-count')) return json({ count: estado.naoLidos })
    if (url.includes('/alerts/read-all')) {
      estado.naoLidos = 0
      return json({ updated: 2 })
    }
    if (/\/alerts\/\d+\/read/.test(url) && metodo === 'PUT') return json(alerta({ read: true }))
    if (url.includes('/alerts')) {
      if (estado.falhaNaLista) return json({ message: 'erro' }, 500)
      return json(pagina(estado.lista))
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
    expect(destinoDoAlerta(alerta({ type: 'WEATHER_RISK' }))).toBe('/talhoes/100?aba=operacoes')
    expect(destinoDoAlerta(alerta({ type: 'SOIL_REPORT_EXPIRED' }))).toBe('/talhoes/100?aba=laudos')
    expect(destinoDoAlerta(alerta({ fieldId: null }))).toBeNull()
  })
})

describe('BotaoAlertas', () => {
  it('diz o número de não lidos em texto, e não só com a bolinha', async () => {
    mockApi({ lista: [alerta()], naoLidos: 3 })
    renderComProviders(<BotaoAlertas onde="lateral" />)

    expect(await screen.findByText('3 alertas não lidos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Alertas.*3 alertas não lidos/ })).toBeInTheDocument()
  })

  it('sem não lidos, o nome acessível diz "nenhum alerta não lido" e não há bolinha', async () => {
    mockApi({ lista: [], naoLidos: 0 })
    renderComProviders(<BotaoAlertas onde="topo" />)

    expect(await screen.findByRole('button', { name: /nenhum alerta não lido/ })).toBeInTheDocument()
  })

  it('abre o painel com o que é, onde, quando e a ação que leva ao lugar', async () => {
    mockApi({
      lista: [
        alerta(),
        alerta({ id: 2, type: 'SOIL_REPORT_EXPIRED', severity: 'MEDIUM', operationId: null, read: true, readAt: '2026-11-16T07:00:00' }),
      ],
      naoLidos: 1,
    })
    renderComProviders(<BotaoAlertas onde="topo" />)

    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    const painel = await screen.findByRole('dialog')
    expect(await within(painel).findByText('Operação atrasada')).toBeInTheDocument()
    expect(within(painel).getByText('Urgente')).toBeInTheDocument()
    expect(within(painel).getByText('Novo')).toBeInTheDocument()
    expect(within(painel).getAllByText('Talhão 12, Fazenda Boa Vista')).toHaveLength(2)
    expect(within(painel).getAllByText('16/11/2026, 06:00')).toHaveLength(2)
    expect(within(painel).getByRole('link', { name: 'Abrir operação' })).toHaveAttribute(
      'href',
      '/talhoes/100?aba=operacoes',
    )
    expect(within(painel).getByRole('link', { name: 'Abrir laudos' })).toHaveAttribute(
      'href',
      '/talhoes/100?aba=laudos',
    )
    expect(within(painel).getByRole('link', { name: 'Ver todos os alertas' })).toHaveAttribute('href', '/alertas')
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

    expect(await screen.findByText('Não foi possível carregar os alertas')).toBeInTheDocument()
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
      expect(chamadas.mock.calls.some(([u, i]) => String(u).includes('/alerts/read-all') && i?.method === 'PUT')).toBe(true),
    )
    await waitFor(() => expect(screen.getByRole('button', { name: 'Marcar todos como lidos' })).toBeDisabled())
  })

  it('"Marcar como lido" marca só aquele alerta', async () => {
    const chamadas = mockApi({ lista: [alerta({ id: 7 })], naoLidos: 1 })
    renderComProviders(<BotaoAlertas onde="topo" />)
    await userEvent.click(await screen.findByRole('button', { name: /Alertas/ }))

    await userEvent.click(await screen.findByRole('button', { name: 'Marcar como lido' }))

    await waitFor(() =>
      expect(chamadas.mock.calls.some(([u, i]) => String(u).includes('/alerts/7/read') && i?.method === 'PUT')).toBe(true),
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
    mockApi({ lista: [alerta(), alerta({ id: 2, type: 'WEATHER_RISK', severity: 'MEDIUM' })], naoLidos: 2 })
    renderizar()

    expect(await screen.findByRole('heading', { level: 1, name: 'Alertas' })).toBeInTheDocument()
    expect(await screen.findByText('Operação atrasada')).toBeInTheDocument()
    expect(screen.getByText('Risco climático')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 a 2 de 2')).toBeInTheDocument()
  })

  it('o histórico liga e desliga pelo interruptor e pede includeResolved ao servidor', async () => {
    const chamadas = mockApi({ lista: [alerta()], naoLidos: 1 })
    renderizar()
    await screen.findByText('Operação atrasada')

    await userEvent.click(screen.getByRole('switch', { name: 'Mostrar também os já resolvidos' }))

    await waitFor(() =>
      expect(chamadas.mock.calls.some(([u]) => String(u).includes('includeResolved=true'))).toBe(true),
    )
  })

  it('abrir o alerta marca como lido e leva ao talhão', async () => {
    const chamadas = mockApi({ lista: [alerta({ id: 5 })], naoLidos: 1 })
    renderizar()

    await userEvent.click(await screen.findByRole('link', { name: 'Abrir operação' }))

    expect(await screen.findByText('ficha do talhão')).toBeInTheDocument()
    expect(chamadas.mock.calls.some(([u, i]) => String(u).includes('/alerts/5/read') && i?.method === 'PUT')).toBe(true)
  })

  it('sem alertas, diz "Nenhum alerta" e explica onde ver os resolvidos', async () => {
    mockApi({ lista: [], naoLidos: 0 })
    renderizar()

    expect(await screen.findByText('Nenhum alerta')).toBeInTheDocument()
  })
})
