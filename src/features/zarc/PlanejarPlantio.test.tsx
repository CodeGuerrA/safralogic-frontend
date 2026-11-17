import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { AvaliacaoZarc, JanelaPlantio } from '@/api/tipos'
import { avaliacao, janela } from './fixtures'
import { PlanejarPlantio } from './PlanejarPlantio'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

interface Chamadas {
  readonly avaliacoes: string[]
  readonly gravacoes: { url: string; corpo: unknown }[]
}

/** Responde a janela, a avaliação (por `veredito`) e a gravação do plano; guarda o que foi pedido. */
function simular(
  veredito: (url: URL) => AvaliacaoZarc,
  resposta: JanelaPlantio = janela(),
  gravacao: () => Response = () => json({}),
): Chamadas {
  const chamadas: Chamadas = { avaliacoes: [], gravacoes: [] }
  vi.spyOn(globalThis, 'fetch').mockImplementation((entrada, init) => {
    const url = String(entrada)
    if (init?.method === 'PUT') {
      chamadas.gravacoes.push({ url, corpo: JSON.parse(String(init.body)) })
      return Promise.resolve(gravacao())
    }
    if (url.includes('/planting-window/evaluation')) {
      chamadas.avaliacoes.push(url)
      return Promise.resolve(json(veredito(new URL(url, 'http://teste'))))
    }
    return Promise.resolve(json(resposta))
  })
  return chamadas
}

function renderizar(props: Partial<React.ComponentProps<typeof PlanejarPlantio>> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <PlanejarPlantio talhaoId={7} hoje="2026-11-16" {...props} />
    </QueryClientProvider>,
  )
}

const dentro = () => avaliacao()
const fora = () =>
  avaliacao({
    status: 'OUT_OF_WINDOW',
    riskPercent: 0,
    decendio: 36,
    managementLevelAssumed: false,
  })

function mudarData(valor: string) {
  fireEvent.change(screen.getByLabelText('Data prevista de plantio'), {
    target: { value: valor },
  })
}

describe('PlanejarPlantio', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('fora da janela, a caixa Entendi muda a escolha devolvida', async () => {
    simular(fora)
    const aoMudar = vi.fn()
    renderizar({ aoMudar })
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
    mudarData('2026-12-28')
    await usuario.click(await screen.findByRole('checkbox', { name: /Entendi/ }))

    await waitFor(() =>
      expect(aoMudar).toHaveBeenLastCalledWith(
        expect.objectContaining({ confirmouForaDaJanela: true }),
      ),
    )
  })

  it('lista os grupos com as faixas de risco escritas e confere a data escolhida', async () => {
    const chamadas = simular(dentro)
    renderizar()
    const usuario = userEvent.setup()

    expect(
      await screen.findByText('20% de 1/out a 31/out; 30% até 30/nov'),
    ).toBeInTheDocument()
    await usuario.click(screen.getByRole('radio', { name: /^Grupo I(?!I)/ }))
    mudarData('2026-11-16')

    expect(
      await screen.findByText('Dentro da janela do ZARC: risco de perda de 20%.'),
    ).toBeInTheDocument()
    expect(chamadas.avaliacoes.at(-1)).toContain('date=2026-11-16')
    expect(chamadas.avaliacoes.at(-1)).toContain('cultivarCycleCode=20')
  })

  it('mostra o contexto do talhão, um dado por linha', async () => {
    simular(dentro)
    renderizar()

    expect(await screen.findByText('Uberlândia (MG)')).toBeInTheDocument()
    expect(screen.getByText('Grupo de solo')).toBeInTheDocument()
    expect(screen.getByText('Fonte')).toBeInTheDocument()
    expect(
      screen.getByText('Portaria 398, de 11/11/2026, safra 2026/2027'),
    ).toBeInTheDocument()
    expect(screen.getByText('Sequeiro')).toBeInTheDocument()
  })

  it('clicar numa célula da grade escolhe o grupo e põe a data no primeiro dia do decêndio', async () => {
    simular(dentro)
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(
      await screen.findByRole('button', {
        name: 'Grupo II, 2º decêndio de outubro, risco de perda de 40%',
      }),
    )

    expect(screen.getByLabelText('Data prevista de plantio')).toHaveValue('2027-10-11')
    expect(screen.getByRole('radio', { name: /Grupo II/ })).toBeChecked()
    expect(
      screen.getByRole('img', {
        name: 'Grupo II, 1º decêndio de janeiro, sem indicação de plantio',
      }),
    ).toBeInTheDocument()
  })

  it('não tem botão de salvar e devolve a escolha por aoMudar', async () => {
    simular(dentro)
    const aoMudar = vi.fn()
    renderizar({ aoMudar })
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('radio', { name: /Grupo II/ }))
    mudarData('2026-11-16')

    await waitFor(() =>
      expect(aoMudar).toHaveBeenLastCalledWith(
        expect.objectContaining({
          codigoDoCiclo: 21,
          data: '2026-11-16',
          confirmouForaDaJanela: false,
          avaliacao: expect.objectContaining({ status: 'IN_WINDOW' }),
        }),
      ),
    )
    expect(screen.queryByRole('button', { name: 'Salvar plano' })).not.toBeInTheDocument()
  })

  it('com "Planejar depois": vem marcado, esconde a data e devolve escolha sem plano', async () => {
    simular(dentro)
    const aoMudar = vi.fn()
    renderizar({ aoMudar, comPlanejarDepois: true })
    const usuario = userEvent.setup()

    expect(await screen.findByRole('radio', { name: /Planejar depois/ })).toBeChecked()
    expect(screen.queryByLabelText('Data prevista de plantio')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(aoMudar).toHaveBeenLastCalledWith(
        expect.objectContaining({ codigoDoCiclo: null, data: '' }),
      ),
    )

    await usuario.click(screen.getByRole('radio', { name: /^Grupo I(?!I)/ }))
    expect(screen.getByLabelText('Data prevista de plantio')).toBeInTheDocument()
    await usuario.click(screen.getByRole('radio', { name: /Planejar depois/ }))
    expect(screen.queryByLabelText('Data prevista de plantio')).not.toBeInTheDocument()
  })

  it('sem "Planejar depois" a opção não existe', async () => {
    simular(dentro)
    renderizar()

    await screen.findByRole('radio', { name: /Grupo II/ })
    expect(
      screen.queryByRole('radio', { name: /Planejar depois/ }),
    ).not.toBeInTheDocument()
  })

  it('abaixo de 768 px a grade não aparece: ficam a lista e a régua do grupo', async () => {
    vi.stubGlobal('matchMedia', (consulta: string) => ({
      matches: true,
      media: consulta,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    simular(dentro)
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    const regua = screen.getByRole('list', {
      name: 'Risco de perda do plantio em cada decêndio do ano',
    })
    expect(within(regua).getAllByRole('img')).toHaveLength(36)
  })

  it('sem janela para o talhão diz o motivo e o que fazer', async () => {
    simular(dentro, janela({ status: 'MUNICIPALITY_NOT_FOUND', crops: [] }))
    renderizar()

    expect(
      await screen.findByText('Não achamos o município da fazenda no ZARC.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Cadastre o município da fazenda/)).toBeInTheDocument()
  })

  it('só oferece "Alterar" o manejo quando a janela traz mais de uma opção, e grava no talhão', async () => {
    const chamadas = simular(
      dentro,
      janela({ managementOptions: ['SEQUEIRO', 'IRRIGADO'], managementLevels: [1, 2] }),
      () => json({ management: 'IRRIGADO', managementLevel: 1, saved: true }),
    )
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('button', { name: 'Alterar' }))
    await usuario.click(screen.getByRole('combobox', { name: 'Manejo' }))
    await usuario.click(await screen.findByRole('option', { name: 'Irrigado' }))
    await usuario.click(screen.getByRole('button', { name: 'Salvar manejo' }))

    await waitFor(() => expect(chamadas.gravacoes).toHaveLength(1))
    expect(chamadas.gravacoes[0]).toEqual({
      url: expect.stringContaining('/fields/7/zarc-profile'),
      corpo: { management: 'IRRIGADO', managementLevel: 1, soilCode: null },
    })
  })
})
