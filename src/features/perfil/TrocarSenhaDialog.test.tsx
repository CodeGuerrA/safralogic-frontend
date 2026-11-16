import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { TrocarSenhaDialog } from './TrocarSenhaDialog'

function abrir() {
  renderComProviders(<TrocarSenhaDialog aberto aoMudarAberto={() => {}} userId="7" />)
  return userEvent.setup()
}

describe('TrocarSenhaDialog em etapas', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('tem as duas seções e o rodapé conta os três itens', async () => {
    const usuario = abrir()

    expect(screen.getByRole('region', { name: 'Sua senha de hoje' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Escolha a senha nova' })).toBeInTheDocument()
    expect(screen.getByText('Faltam 3 itens para trocar a senha.')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Senha atual'), 'Antiga@123')

    expect(screen.getByText('Faltam 2 itens para trocar a senha.')).toBeInTheDocument()
  })

  it('o resumo mostra o andamento sem expor a senha digitada', async () => {
    const usuario = abrir()
    const resumo = screen.getByRole('complementary', { name: 'Resumo da troca' })

    await usuario.type(screen.getByLabelText('Senha atual'), 'Antiga@123')
    await usuario.type(screen.getByLabelText('Nova senha'), 'Nova@12345')
    await usuario.type(screen.getByLabelText('Confirmar nova senha'), 'Nova@12345')

    expect(within(resumo).getByText('Preenchida')).toBeInTheDocument()
    expect(within(resumo).getByText('Forte o bastante')).toBeInTheDocument()
    expect(within(resumo).getByText('Confere com a nova senha')).toBeInTheDocument()
    expect(resumo).not.toHaveTextContent('Nova@12345')
    expect(screen.getByText('Tudo pronto para trocar a senha.')).toBeInTheDocument()
  })
})
