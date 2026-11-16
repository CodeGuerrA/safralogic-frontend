import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { GerarRelatorioDialog } from './GerarRelatorioDialog'

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function abrir() {
  vi.spyOn(globalThis, 'fetch').mockImplementation((entrada) => {
    const url = String(entrada)
    if (url.includes('/farms'))
      return Promise.resolve(
        json([{ id: 10, producerId: 1, name: 'Fazenda Boa Vista', fieldCount: 1 }]),
      )
    if (url.includes('/fields'))
      return Promise.resolve(
        json([
          {
            id: 100,
            farmId: 10,
            identification: 'Talhão Norte',
            area: 12,
            soilType: 'Argiloso',
          },
        ]),
      )
    return Promise.resolve(json([]))
  })
  renderComProviders(
    <GerarRelatorioDialog aberto aoMudarAberto={() => {}} aoGerar={vi.fn()} />,
  )
  return userEvent.setup()
}

describe('GerarRelatorioDialog em etapas', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('tem as duas seções e o rodapé conta fazenda e talhão', async () => {
    const usuario = abrir()

    expect(screen.getByRole('region', { name: 'Fazenda e talhão' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Conteúdo' })).toBeInTheDocument()
    expect(screen.getByText('Faltam 2 itens para gerar o relatório.')).toBeInTheDocument()

    await usuario.click(screen.getByLabelText('Fazenda'))
    await usuario.click(await screen.findByRole('option', { name: 'Fazenda Boa Vista' }))

    expect(screen.getByText('Falta 1 item para gerar o relatório.')).toBeInTheDocument()
  })

  it('o resumo mostra a fazenda escolhida', async () => {
    const usuario = abrir()
    const resumo = screen.getByRole('complementary', { name: 'Resumo do relatório' })
    expect(within(resumo).getByText('Escolha a fazenda')).toBeInTheDocument()

    await usuario.click(screen.getByLabelText('Fazenda'))
    await usuario.click(await screen.findByRole('option', { name: 'Fazenda Boa Vista' }))

    expect(within(resumo).getByText('Fazenda Boa Vista')).toBeInTheDocument()
  })
})
