import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { AvaliacaoZarc, JanelaPlantio } from '@/api/tipos'
import { avaliacao, janela } from './fixtures'
import { PlanoDaSafra } from './PlanoDaSafra'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

interface Gravacao {
  readonly url: string
  readonly corpo: unknown
}

/** Responde a janela, a avaliação (por `veredito`) e a gravação do plano; guarda o que foi gravado. */
function simular(
  veredito: () => AvaliacaoZarc,
  gravacao: () => Response = () => json({}),
  servida: JanelaPlantio = janela(),
): Gravacao[] {
  const gravacoes: Gravacao[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation((entrada, init) => {
    const url = String(entrada)
    if (init?.method === 'PUT') {
      gravacoes.push({ url, corpo: JSON.parse(String(init.body)) })
      return Promise.resolve(gravacao())
    }
    if (url.includes('/planting-window/evaluation'))
      return Promise.resolve(json(veredito()))
    return Promise.resolve(json(servida))
  })
  return gravacoes
}

function renderizar(sobre: Partial<JanelaPlantio> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <PlanoDaSafra talhaoId={7} safraId={3} janela={janela(sobre)} />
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

async function escolherGrupoEData(data: string) {
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
  mudarData(data)
  return usuario
}

describe('PlanoDaSafra', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('planeja pelo rodapé do modal: grava o plano da safra e fecha', async () => {
    const gravacoes = simular(dentro)
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(screen.getByRole('button', { name: 'Planejar o plantio' }))
    await usuario.click(await screen.findByRole('radio', { name: /^Grupo I(?!I)/ }))
    mudarData('2026-11-16')
    await screen.findByText('Dentro da janela do ZARC: risco de perda de 20%.')
    await usuario.click(screen.getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(gravacoes).toEqual([
      {
        url: expect.stringContaining('/cycles/3/planting-plan'),
        corpo: { cultivarCycleCode: 20, plannedPlantingDate: '2026-11-16' },
      },
    ])
  })

  it('com plano, "Mudar o plano" abre o mesmo modal com o plano atual escolhido', async () => {
    const comPlano = janela({
      plan: {
        cycleId: 3,
        cultivarCycleCode: 21,
        plannedPlantingDate: '2026-11-20',
        evaluation: avaliacao({ cultivarCycleCode: 21 }),
      },
    })
    simular(dentro, () => json({}), comPlano)
    renderizar(comPlano)
    const usuario = userEvent.setup()

    await usuario.click(screen.getByRole('button', { name: 'Mudar o plano' }))

    expect(await screen.findByRole('radio', { name: /Grupo II/ })).toBeChecked()
    expect(screen.getByLabelText('Data prevista de plantio')).toHaveValue('2026-11-20')
  })

  it('na ficha o plano é obrigatório: não há "Planejar depois"', async () => {
    simular(dentro)
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(screen.getByRole('button', { name: 'Planejar o plantio' }))

    await screen.findByRole('radio', { name: /Grupo II/ })
    expect(
      screen.queryByRole('radio', { name: /Planejar depois/ }),
    ).not.toBeInTheDocument()
  })

  it('sem grupo nem data escolhidos, pede a escolha e não grava', async () => {
    const gravacoes = simular(dentro)
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(screen.getByRole('button', { name: 'Planejar o plantio' }))
    await screen.findByRole('radio', { name: /^Grupo I(?!I)/ })
    await usuario.click(screen.getByRole('button', { name: 'Salvar plano' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Escolha o grupo da cultivar e a data prevista de plantio.',
    )
    expect(gravacoes).toHaveLength(0)
  })

  it('fora da janela sem marcar mostra o erro, leva o foco à caixa Entendi e não grava', async () => {
    const gravacoes = simular(fora)
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(screen.getByRole('button', { name: 'Planejar o plantio' }))
    await escolherGrupoEData('2026-12-28')
    const caixa = await screen.findByRole('checkbox', { name: /Entendi/ })
    await usuario.click(screen.getByRole('button', { name: 'Salvar plano' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A data está fora da janela do ZARC. Marque que entendeu',
    )
    expect(caixa).toHaveFocus()
    expect(gravacoes).toHaveLength(0)

    // Recusar de novo leva o foco de volta, mesmo depois de a pessoa sair da caixa.
    await usuario.click(screen.getByLabelText('Data prevista de plantio'))
    await usuario.click(screen.getByRole('button', { name: 'Salvar plano' }))
    expect(caixa).toHaveFocus()
  })

  it('fora da janela com a caixa marcada grava', async () => {
    const gravacoes = simular(fora)
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(screen.getByRole('button', { name: 'Planejar o plantio' }))
    await escolherGrupoEData('2026-12-28')
    await usuario.click(await screen.findByRole('checkbox', { name: /Entendi/ }))
    await usuario.click(screen.getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(gravacoes).toHaveLength(1))
    expect(gravacoes[0]!.corpo).toEqual({
      cultivarCycleCode: 20,
      plannedPlantingDate: '2026-12-28',
    })
  })

  it('erro do servidor mostra a frase do motivo e mantém o modal aberto', async () => {
    simular(dentro, () =>
      json(
        {
          status: 422,
          messages: ['Grupo da cultivar fora da janela'],
          code: 'CYCLE_NOT_IN_WINDOW',
        },
        422,
      ),
    )
    renderizar()
    const usuario = userEvent.setup()

    await usuario.click(screen.getByRole('button', { name: 'Planejar o plantio' }))
    await escolherGrupoEData('2026-11-16')
    await screen.findByText('Dentro da janela do ZARC: risco de perda de 20%.')
    await usuario.click(screen.getByRole('button', { name: 'Salvar plano' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O ZARC não tem este grupo de cultivar para este talhão',
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
