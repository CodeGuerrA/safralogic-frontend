import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { PainelCiclo } from './PainelCiclo'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('PainelCiclo', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sem ciclo ativo, mostra "Iniciar safra" habilitado quando há cultura', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json([]))

    renderComProviders(<PainelCiclo talhaoId={100} culturaAtual="Soja" />)

    const botao = await screen.findByRole('button', { name: 'Iniciar safra' })
    expect(botao).not.toBeDisabled()
  })

  it('sem cultura definida, desabilita "Iniciar safra" e explica o porquê', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json([]))

    renderComProviders(<PainelCiclo talhaoId={100} culturaAtual={null} />)

    const botao = await screen.findByRole('button', { name: 'Iniciar safra' })
    expect(botao).toBeDisabled()
    // O botão já existe enquanto a lista de ciclos carrega; o motivo vem depois dela.
    expect(
      await screen.findByText('Defina a cultura do talhão antes de iniciar a safra.'),
    ).toBeInTheDocument()
  })

  it('com ciclo ativo, mostra os dados dele e o botão de encerrar', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json([
        {
          id: 1,
          fieldId: 100,
          name: 'Safra Soja 2025/26',
          culture: 'Soja',
          startDate: '2025-10-01',
          endDate: null,
          status: 'ACTIVE',
        },
      ]),
    )

    renderComProviders(<PainelCiclo talhaoId={100} culturaAtual="Soja" />)

    expect(await screen.findByText('Safra Soja 2025/26')).toBeInTheDocument()
    expect(screen.getByText('01/10/2025')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Encerrar safra' })).toBeInTheDocument()
  })

  it('mostra o histórico de safras encerradas', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      json([
        {
          id: 2,
          fieldId: 100,
          name: 'Safra Milho 2024/25',
          culture: 'Milho',
          startDate: '2024-10-01',
          endDate: '2025-03-15',
          status: 'COMPLETED',
        },
      ]),
    )

    renderComProviders(<PainelCiclo talhaoId={100} culturaAtual="Soja" />)

    expect(await screen.findByText('Safra Milho 2024/25')).toBeInTheDocument()
    expect(screen.getByText('01/10/2024')).toBeInTheDocument()
    expect(screen.getByText('15/03/2025')).toBeInTheDocument()
    expect(screen.getByText('Encerrada')).toBeInTheDocument()
  })

  it('iniciar ciclo passa pelos dois passos e dispara POST', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (_input, init) => {
        if (init?.method === 'POST') {
          return json({
            id: 1,
            fieldId: 100,
            name: 'Safra Soja 2026/27',
            culture: 'Soja',
            startDate: '2026-08-17',
            endDate: null,
            status: 'ACTIVE',
          })
        }
        return json([])
      })
    const usuario = userEvent.setup()

    renderComProviders(<PainelCiclo talhaoId={100} culturaAtual="Soja" />)

    await usuario.click(await screen.findByRole('button', { name: 'Iniciar safra' }))
    const dialog = await screen.findByRole('dialog', { name: 'Iniciar safra' })
    fireEvent.change(within(dialog).getByLabelText('Início da safra'), {
      target: { value: '2026-08-10' },
    })
    // Passo 1, o início; passo 2, o plano (sem janela do ZARC aqui, a safra começa sem plano).
    await usuario.click(within(dialog).getByRole('button', { name: 'Continuar' }))
    await usuario.click(await within(dialog).findByRole('button', { name: 'Iniciar safra' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/fields/100/cycles') && init?.method === 'POST',
      )
      expect(chamada).toBeDefined()
      expect(JSON.parse(String(chamada![1]!.body))).toEqual({ startedOn: '2026-08-10' })
    })
  })

  it('encerrar ciclo confirma e dispara PUT no cycleId certo', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (_input, init) => {
        if (init?.method === 'PUT') {
          return json({
            id: 1,
            fieldId: 100,
            name: 'Safra Soja 2025/26',
            culture: 'Soja',
            startDate: '2025-10-01',
            endDate: '2026-08-17',
            status: 'COMPLETED',
          })
        }
        return json([
          {
            id: 1,
            fieldId: 100,
            name: 'Safra Soja 2025/26',
            culture: 'Soja',
            startDate: '2025-10-01',
            endDate: null,
            status: 'ACTIVE',
          },
        ])
      })
    const usuario = userEvent.setup()

    renderComProviders(<PainelCiclo talhaoId={100} culturaAtual="Soja" />)

    await usuario.click(await screen.findByRole('button', { name: 'Encerrar safra' }))
    const dialog = screen.getByRole('alertdialog')
    await usuario.click(within(dialog).getByRole('button', { name: 'Encerrar safra' }))

    await waitFor(() => {
      const chamada = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/cycles/1/finalize') && init?.method === 'PUT',
      )
      expect(chamada).toBeDefined()
    })
  })

  it('a linha da safra em exibição se marca por aria-current e por texto, e a linha não repete o botão de colheita', async () => {
    const ativa = {
      id: 1,
      fieldId: 100,
      name: 'Safra Soja 2025/26',
      culture: 'Soja',
      startDate: '2025-10-01',
      endDate: null,
      status: 'ACTIVE' as const,
    }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada) =>
      String(entrada).endsWith('/result') ? json({}) : json([ativa]),
    )

    renderComProviders(
      <PainelCiclo talhaoId={100} culturaAtual="Soja" safraSelecionada={ativa} />,
    )

    const nome = await screen.findByText('Safra Soja 2025/26')
    const linha = nome.closest('tr')
    expect(linha).toHaveAttribute('aria-current', 'true')
    expect(within(linha as HTMLElement).getByText('Em exibição')).toBeInTheDocument()
    // Sem data de fim, a coluna não repete o "Em andamento" do selo de situação.
    expect(within(linha as HTMLElement).getByText('Sem data de fim')).toBeInTheDocument()
    expect(within(linha as HTMLElement).getAllByText('Em andamento')).toHaveLength(1)
    // Uma ação só: a colheita se lança no resultado, onde a conta muda.
    expect(
      within(linha as HTMLElement).queryByRole('button', { name: /colheita/i }),
    ).not.toBeInTheDocument()
    // Exatamente uma ação de colheita na página, com o nome do caso, sem depender de onde ela fica.
    await screen.findByRole('button', { name: 'Lançar colheita' })
    expect(
      screen.getAllByRole('button', { name: /^(Lançar|Corrigir) colheita$/ }),
    ).toHaveLength(1)
  })

  it('com colheita lançada, a página tem uma única ação, "Corrigir colheita"', async () => {
    const ativa = {
      id: 1,
      fieldId: 100,
      name: 'Safra Soja 2025/26',
      culture: 'Soja',
      startDate: '2025-10-01',
      endDate: null,
      status: 'ACTIVE' as const,
      harvestedBags: 9000,
    }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada) =>
      String(entrada).endsWith('/result')
        ? json({ harvestedBags: 9000, salePricePerBag: 120 })
        : json([ativa]),
    )

    renderComProviders(
      <PainelCiclo talhaoId={100} culturaAtual="Soja" safraSelecionada={ativa} />,
    )

    await screen.findByRole('button', { name: 'Corrigir colheita' })
    expect(
      screen.getAllByRole('button', { name: /^(Lançar|Corrigir) colheita$/ }),
    ).toHaveLength(1)
    expect(
      screen.queryByRole('button', { name: 'Lançar colheita' }),
    ).not.toBeInTheDocument()
  })
})
