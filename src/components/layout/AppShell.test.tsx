import { afterEach, describe, expect, it } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { AssistenteProvider } from '@/features/assistente/AssistenteProvider'
import { AppShell } from './AppShell'

function renderizarShell(caminho = '/produtores') {
  return renderComProviders(
    <AssistenteProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/produtores" element={<p>tela de produtores</p>} />
          <Route path="/fazendas" element={<p>tela de fazendas</p>} />
        </Route>
      </Routes>
    </AssistenteProvider>,
    { initialEntries: [caminho] },
  )
}

const menuLateral = () =>
  screen.getAllByRole('navigation', { name: 'Navegação principal' })[0]!

describe('AppShell (UI-01)', () => {
  afterEach(() => localStorage.clear())

  it('agrupa os itens do menu e não mostra mais "Módulo N"', () => {
    renderizarShell()

    const menu = within(menuLateral())
    expect(menu.getByText('Cadastros')).toBeInTheDocument()
    expect(menu.getByText('Conhecimento')).toBeInTheDocument()
    expect(menu.getByRole('link', { name: 'Produtores' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.queryByText(/Módulo \d/)).not.toBeInTheDocument()
    // O título é da página (CabecalhoPagina), não do cabeçalho do app.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it('recolhido, cada ícone mantém o nome para o teclado e o leitor de tela', async () => {
    const usuario = userEvent.setup()
    renderizarShell()

    await usuario.click(screen.getByRole('button', { name: 'Recolher menu' }))

    const menu = within(menuLateral())
    expect(menu.queryByText('Cadastros')).not.toBeInTheDocument()
    const fazendas = menu.getByRole('link', { name: 'Fazendas' })
    expect(fazendas).not.toHaveTextContent('Fazendas')
    // Regressão: dentro do TooltipTrigger o className em função virava texto e cada
    // item recolhido ganhava a sombra do ativo.
    expect(menu.getByRole('link', { name: 'Produtores' })).toHaveClass('bg-sidebar-selecionado')
    expect(fazendas).not.toHaveClass('bg-sidebar-selecionado')

    fazendas.focus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Fazendas')
  })

  it('lembra o menu recolhido na próxima visita', async () => {
    const usuario = userEvent.setup()
    const { unmount } = renderizarShell()
    await usuario.click(screen.getByRole('button', { name: 'Recolher menu' }))
    unmount()

    renderizarShell()

    expect(screen.getByRole('button', { name: 'Expandir menu' })).toBeInTheDocument()
  })

  it('a gaveta fecha com Esc e devolve o foco ao botão que abriu', async () => {
    const usuario = userEvent.setup()
    renderizarShell()
    const abrir = screen.getByRole('button', { name: 'Abrir menu' })

    await usuario.click(abrir)
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument()

    await usuario.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(abrir).toHaveFocus()
  })

  it('escolher um item na gaveta navega e fecha a gaveta', async () => {
    const usuario = userEvent.setup()
    renderizarShell()

    await usuario.click(screen.getByRole('button', { name: 'Abrir menu' }))
    const gaveta = screen.getByRole('dialog', { name: 'Menu' })
    await usuario.click(within(gaveta).getByRole('link', { name: 'Fazendas' }))

    expect(screen.getByText('tela de fazendas')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('o assistente abre pelo cabeçalho, sem botão flutuante sobre a página', async () => {
    const usuario = userEvent.setup()
    renderizarShell()
    const assistente = screen.getByRole('button', { name: 'Assistente' })

    expect(assistente.closest('header')).not.toBeNull()
    expect(assistente).toHaveAttribute('aria-expanded', 'false')

    await usuario.click(assistente)

    expect(assistente).toHaveAttribute('aria-expanded', 'true')
  })
})
