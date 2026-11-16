import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Fazenda } from '@/api/tipos'
import { InsumoFormDialog } from './InsumoFormDialog'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const FAZENDAS = [{ id: 10, name: 'Fazenda Boa Vista' }] as unknown as Fazenda[]

function mockPost() {
  const corpos: unknown[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    corpos.push(init?.body ? JSON.parse(String(init.body)) : null)
    return new Response(JSON.stringify({ id: 1 }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  return corpos
}

describe('InsumoFormDialog', () => {
  afterEach(() => vi.restoreAllMocks())

  it('cadastro: seções numeradas, opcionais marcadas e "Faltam 4 itens"', () => {
    renderComProviders(
      <InsumoFormDialog aberto aoMudarAberto={vi.fn()} fazendas={FAZENDAS} aoSalvar={vi.fn()} />,
    )

    expect(screen.getByRole('heading', { name: 'Qual insumo' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Onde fica' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Quanto já tem' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Quando avisar que está acabando' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Opcional')).toHaveLength(2)
    expect(screen.getByText('Faltam 4 itens para cadastrar o insumo.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cadastrar insumo' })).toBeInTheDocument()
  })

  it('o resumo acompanha o que foi digitado e o faltam diminui', async () => {
    renderComProviders(
      <InsumoFormDialog aberto aoMudarAberto={vi.fn()} fazendas={FAZENDAS} aoSalvar={vi.fn()} />,
    )

    await userEvent.type(screen.getByLabelText('Nome'), 'Ureia 45%')

    expect(screen.getByRole('complementary', { name: 'Resumo do insumo' })).toHaveTextContent(
      'Ureia 45%',
    )
    expect(screen.getByText('Faltam 3 itens para cadastrar o insumo.')).toBeInTheDocument()
  })

  it('envia o mesmo corpo de antes', async () => {
    const corpos = mockPost()
    const aoSalvar = vi.fn()
    renderComProviders(
      <InsumoFormDialog
        aberto
        aoMudarAberto={vi.fn()}
        fazendas={FAZENDAS}
        fazendaInicial={10}
        aoSalvar={aoSalvar}
      />,
    )

    await userEvent.type(screen.getByLabelText('Nome'), 'Ureia 45%')
    await userEvent.click(screen.getByRole('combobox', { name: 'Grupo' }))
    await userEvent.click(await screen.findByRole('option', { name: /fertiliz|adub/i }))
    await userEvent.click(screen.getByRole('combobox', { name: 'Unidade' }))
    await userEvent.click(await screen.findByRole('option', { name: /quilo|kg/i }))
    await userEvent.type(screen.getByLabelText(/Estoque mínimo/), '50')
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar insumo' }))

    await waitFor(() => expect(aoSalvar).toHaveBeenCalled())
    expect(corpos[0]).toMatchObject({
      farmId: 10,
      name: 'Ureia 45%',
      unit: 'KG',
      minimumBalance: 50,
    })
  })
})
