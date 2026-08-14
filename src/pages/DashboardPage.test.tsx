import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { DashboardPage } from './DashboardPage'

function respostaJson(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('DashboardPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mostra esqueleto enquanto carrega', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => {}))
    const { container } = renderComProviders(<DashboardPage />)

    expect(container.querySelector('.pulsa')).not.toBeNull()
  })

  it('mostra erro com ação de recarregar quando o backend está fora', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<DashboardPage />)

    expect(
      await screen.findByText('Não deu para carregar o painel', undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tentar de novo/i })).toBeInTheDocument()
  })

  it('conta os indicadores e monta os eventos com o nome do talhão', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/producers')) return respostaJson([{ id: 1, name: 'João' }])
      if (url.includes('/farms'))
        return respostaJson([{ id: 10, producerId: 1, name: 'Boa Vista' }])
      if (url.includes('/fields'))
        return respostaJson([
          {
            id: 100,
            farmId: 10,
            identification: 'Talhão 12',
            area: 50,
            soilType: 'Argiloso',
          },
        ])
      if (url.includes('/operations'))
        return respostaJson([
          {
            id: 999,
            fieldId: 100,
            type: 'PLANTING',
            status: 'PENDING',
            date: '2026-08-20',
            time: '07:30:00',
          },
          {
            id: 998,
            fieldId: 100,
            type: 'HARVESTING',
            status: 'COMPLETED',
            date: '2026-08-21',
          },
        ])
      return respostaJson([])
    })

    renderComProviders(<DashboardPage />)

    // 1 produtor, 1 fazenda, 1 talhão e 1 operação PENDENTE (a concluída não conta)
    expect(await screen.findByText('Operações pendentes')).toBeInTheDocument()
    const valores = await screen.findAllByText('1')
    expect(valores.length).toBeGreaterThanOrEqual(4)

    /*
     * O join com o talhão acontece no cliente. Desde o redesenho o evento é
     * uma pílula que mostra o TALHÃO (o tipo vem do ícone e da cor), então o
     * que se verifica é o nome resolvido — não mais o id.
     */
    expect((await screen.findAllByText(/Talhão 12/)).length).toBeGreaterThan(0)
  })

  it('avisa quando não há operação agendada', async () => {
    // mockImplementation, não mockResolvedValue: o corpo de um Response só pode
    // ser lido uma vez, e aqui são 4 chamadas. Reusar o mesmo objeto quebra da
    // segunda em diante.
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => respostaJson([]))
    renderComProviders(<DashboardPage />)

    expect(await screen.findByText(/Nenhuma operação agendada ainda/)).toBeInTheDocument()
  })

  it('refaz as buscas ao clicar em tentar de novo', async () => {
    const user = userEvent.setup()
    const spy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('Failed to fetch'))
    renderComProviders(<DashboardPage />)

    await screen.findByText('Não deu para carregar o painel', undefined, {
      timeout: 5000,
    })
    const chamadasAntes = spy.mock.calls.length

    await user.click(screen.getByRole('button', { name: /tentar de novo/i }))

    expect(spy.mock.calls.length).toBeGreaterThan(chamadasAntes)
  })
})
