import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import type { Ciclo } from '@/api/tipos'
import { ColheitaFormDialog } from './ColheitaFormDialog'

const safra: Ciclo = {
  id: 900,
  fieldId: 100,
  name: 'Soja 2025/26',
  culture: 'Soja',
  startDate: '2025-10-01',
  endDate: null,
  status: 'ACTIVE',
}

function abrir() {
  renderComProviders(
    <ColheitaFormDialog
      aberto
      aoMudarAberto={() => {}}
      safra={safra}
      talhaoId={100}
      aoSalvar={vi.fn()}
    />,
  )
  return userEvent.setup()
}

describe('ColheitaFormDialog em etapas', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('divide em seções numeradas, com a venda opcional', () => {
    abrir()

    expect(screen.getByRole('region', { name: 'Colheita' })).toBeInTheDocument()
    const venda = screen.getByRole('region', { name: 'Venda' })
    expect(within(venda).getByText('Opcional')).toBeInTheDocument()
  })

  it('o rodapé diz que falta 1 item até digitar as sacas', async () => {
    const usuario = abrir()

    expect(screen.getByText('Falta 1 item para lançar a colheita.')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Sacas colhidas'), '850')

    expect(screen.getByText('Tudo pronto para lançar a colheita.')).toBeInTheDocument()
  })

  it('o resumo mostra o que foi digitado', async () => {
    const usuario = abrir()
    const resumo = screen.getByRole('complementary', { name: 'Resumo da colheita' })
    expect(within(resumo).getByText('Digite as sacas colhidas')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Sacas colhidas'), '850')
    await usuario.type(screen.getByLabelText(/Preço da saca/), '120,5')

    expect(within(resumo).getByText('850,00 sacas')).toBeInTheDocument()
    expect(within(resumo).getByText(/R\$\s*120,50/)).toBeInTheDocument()
  })
})
