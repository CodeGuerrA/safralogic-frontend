import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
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

  describe('com operações (hoje é 09/10/2026)', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 9, 9, 9, 0))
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
              id: 1,
              fieldId: 100,
              type: 'FERTILIZING',
              status: 'PENDING',
              date: '2026-10-07',
              time: '06:45:00',
            },
            {
              id: 2,
              fieldId: 100,
              type: 'SPRAYING',
              status: 'PENDING',
              date: '2026-10-09',
              time: '06:00:00',
            },
            {
              id: 3,
              fieldId: 100,
              type: 'LIMING',
              status: 'PENDING',
              date: '2026-10-12',
              time: '08:00:00',
            },
            {
              id: 4,
              fieldId: 100,
              type: 'PLANTING',
              status: 'COMPLETED',
              date: '2026-10-08',
              time: '07:00:00',
            },
          ])
        return respostaJson([])
      })
    })
    afterEach(() => vi.useRealTimers())

    it('o cabeçalho tem só o título e a ação "Agendar operação", sem linha embaixo', async () => {
      renderComProviders(<DashboardPage />)

      expect(
        await screen.findByRole('button', { name: 'Agendar operação' }),
      ).toBeInTheDocument()
      expect(
        screen.queryByText('Sexta-feira, 9 de outubro de 2026'),
      ).not.toBeInTheDocument()
    })

    it('"Hoje" junta a de hoje e a atrasada; a concluída não aparece', async () => {
      renderComProviders(<DashboardPage />, {
        initialEntries: ['/dashboard?visao=agenda'],
      })

      const hoje = (await screen.findByRole('heading', { name: /^Hoje/ })).closest(
        'section',
      )!
      expect(within(hoje).getByText('Adubação')).toBeInTheDocument()
      expect(within(hoje).getByText('Atrasada há 2 dias')).toBeInTheDocument()
      expect(within(hoje).getByText('Pulverização')).toBeInTheDocument()
      expect(within(hoje).queryByText('Plantio')).not.toBeInTheDocument()
    })

    it('no celular abre na agenda: o dia do mês não cabe o toque de 44 px', async () => {
      const original = globalThis.matchMedia
      globalThis.matchMedia = ((consulta: string) => ({
        ...original(consulta),
        matches: consulta.includes('max-width'),
      })) as typeof globalThis.matchMedia
      try {
        renderComProviders(<DashboardPage />)

        expect(await screen.findByRole('heading', { name: /^Hoje/ })).toBeInTheDocument()
        expect(screen.getByRole('tab', { name: 'Agenda' })).toHaveAttribute(
          'aria-selected',
          'true',
        )
      } finally {
        globalThis.matchMedia = original
      }
    })

    it('do detalhe da operação na agenda, "Finalizar" abre o passo do relato obrigatório', async () => {
      const usuario = userEvent.setup()
      renderComProviders(<DashboardPage />, {
        initialEntries: ['/dashboard?visao=agenda'],
      })

      const hoje = (await screen.findByRole('heading', { name: /^Hoje/ })).closest(
        'section',
      )!
      await usuario.click(within(hoje).getByRole('button', { name: /Pulverização/ }))
      await usuario.click(await screen.findByRole('button', { name: 'Finalizar' }))

      const passo = await screen.findByRole('dialog', { name: 'Finalizar operação' })
      expect(within(passo).getByLabelText('O que foi feito')).toBeInTheDocument()
      expect(within(passo).getByRole('button', { name: 'Finalizar operação' })).toBeDisabled()
    })

    it('"Próximos 7 dias" agrupa por dia', async () => {
      renderComProviders(<DashboardPage />, {
        initialEntries: ['/dashboard?visao=agenda'],
      })

      const proximos = (
        await screen.findByRole('heading', { name: /^Próximos 7 dias/ })
      ).closest('section')!
      expect(within(proximos).getByText('Segunda, 12 de outubro')).toBeInTheDocument()
      expect(within(proximos).getByText('Calagem')).toBeInTheDocument()
    })

    it('os indicadores contam hoje, a semana, as atrasadas e o total a fazer', async () => {
      renderComProviders(<DashboardPage />)

      const resumo = await screen.findByRole('region', { name: 'Resumo da agenda' })
      await vi.waitFor(() =>
        expect(resumo).toHaveTextContent(
          'Para hoje2operações, 1 atrasadaNos próximos 7 dias1operaçõesAtrasadas1precisam remarcarA fazer3no total',
        ),
      )
    })

    it('a aba "Visitas" consulta o mês corrente de todos os talhões', async () => {
      const usuario = userEvent.setup()
      renderComProviders(<DashboardPage />)

      await usuario.click(await screen.findByRole('tab', { name: 'Visitas' }))

      expect(await screen.findByText('Nenhuma visita neste período')).toBeInTheDocument()
      expect(screen.getByLabelText('De')).toHaveValue('2026-10-01')
      expect(screen.getByLabelText('Até')).toHaveValue('2026-10-31')
      const urls = vi.mocked(globalThis.fetch).mock.calls.map(([url]) => String(url))
      expect(
        urls.some(
          (u) =>
            u.includes('/visits?') &&
            u.includes('from=2026-10-01') &&
            u.includes('to=2026-10-31'),
        ),
      ).toBe(true)
    })

    it('abre no calendário do mês; a aba "Agenda" troca para a lista', async () => {
      const usuario = userEvent.setup()
      renderComProviders(<DashboardPage />)

      expect(await screen.findByRole('tab', { name: 'Mês' })).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await usuario.click(screen.getByRole('tab', { name: 'Agenda' }))

      expect(await screen.findByRole('heading', { name: /^Hoje/ })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Agenda' })).toHaveAttribute(
        'aria-selected',
        'true',
      )
    })
  })

  it('sem nenhuma operação, o calendário continua na tela, vazio', async () => {
    // mockImplementation, não mockResolvedValue: o corpo de um Response só pode
    // ser lido uma vez, e aqui são 4 chamadas.
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => respostaJson([]))
    renderComProviders(<DashboardPage />)

    expect(await screen.findByRole('tab', { name: 'Mês' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Agenda' })).toBeInTheDocument()
    expect(screen.queryByText('Nenhuma operação agendada')).not.toBeInTheDocument()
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
