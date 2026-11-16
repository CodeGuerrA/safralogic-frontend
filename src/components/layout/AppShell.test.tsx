import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
          <Route path="/produtores/:id" element={<p>ficha do produtor</p>} />
          <Route path="/fazendas" element={<p>tela de fazendas</p>} />
          <Route path="/dashboard" element={<p>tela da agenda</p>} />
        </Route>
      </Routes>
    </AssistenteProvider>,
    { initialEntries: [caminho] },
  )
}

// O sino do menu consulta os alertas; sem resposta, o cliente trata como sessão vencida e sai para o login.
beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada) => {
    const corpo = String(entrada).includes('unread-count')
      ? { count: 0 }
      : { content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } }
    return new Response(JSON.stringify(corpo), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })
})

afterEach(() => vi.restoreAllMocks())

const menuLateral = () =>
  screen.getAllByRole('navigation', { name: 'Navegação principal' })[0]!

describe('AppShell (UI-01)', () => {
  it('a marca leva à Agenda, no menu e no cabeçalho do celular', async () => {
    renderizarShell()

    const marcas = screen.getAllByRole('link', { name: 'SafraLogic, ir para a Agenda' })
    expect(marcas).toHaveLength(2)
    for (const marca of marcas) expect(marca).toHaveAttribute('href', '/dashboard')

    await userEvent.click(marcas[0]!)
    expect(await screen.findByText('tela da agenda')).toBeInTheDocument()
  })

  it('agrupa os itens do menu e não mostra mais "Módulo N"', () => {
    renderizarShell()

    const menu = within(menuLateral())
    expect(menu.getByText('Dia a dia')).toBeInTheDocument()
    expect(menu.getByText('Cadastros')).toBeInTheDocument()
    expect(menu.getByText('Consultas')).toBeInTheDocument()
    // "Dia a dia" é fixo: título sem botão, sempre aberto, com o Assistente dentro.
    expect(menu.queryByRole('button', { name: 'Dia a dia' })).not.toBeInTheDocument()
    expect(menu.getByRole('list', { name: 'Dia a dia' })).toContainElement(
      menu.getByRole('button', { name: 'Assistente' }),
    )
    expect(menu.getByRole('link', { name: 'Produtores' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.queryByText(/Módulo \d/)).not.toBeInTheDocument()
    // O título é da página (CabecalhoPagina), não do cabeçalho do app.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it('o menu mostra sempre o nome de cada item, sem modo recolhido', () => {
    renderizarShell()

    const menu = within(menuLateral())
    for (const nome of ['Agendamento', 'Produtores', 'Fazendas', 'Talhões']) {
      expect(menu.getByRole('link', { name: nome })).toHaveTextContent(nome)
    }
    expect(
      screen.queryByRole('button', { name: /Recolher menu|Expandir menu/ }),
    ).not.toBeInTheDocument()
  })

  it('o item aberto se marca além da cor: aria-current e peso do texto', () => {
    renderizarShell('/produtores/12')

    const menu = within(menuLateral())
    const aberto = menu.getByRole('link', { name: 'Produtores' })
    const outro = menu.getByRole('link', { name: 'Fazendas' })
    expect(aberto).toHaveAttribute('aria-current', 'page')
    expect(aberto).toHaveClass('font-semibold')
    expect(outro).not.toHaveAttribute('aria-current')
    expect(outro).not.toHaveClass('font-semibold')
  })

  it('o menu da conta tem Meu perfil, Trocar senha e Sair', async () => {
    const usuario = userEvent.setup()
    renderizarShell()

    await usuario.click(screen.getAllByRole('button', { name: /Usuário/ })[0]!)

    const itens = await screen.findAllByRole('menuitem')
    expect(itens.map((item) => item.textContent)).toEqual([
      'Meu perfil',
      'Trocar senha',
      'Sair',
    ])
    expect(itens[0]).toHaveAttribute('href', '/perfil')
  })

  it('Trocar senha abre a janela com os três campos', async () => {
    const usuario = userEvent.setup()
    renderizarShell()

    await usuario.click(screen.getAllByRole('button', { name: /Usuário/ })[0]!)
    await usuario.click(await screen.findByRole('menuitem', { name: 'Trocar senha' }))

    const janela = await screen.findByRole('dialog', { name: 'Trocar senha' })
    expect(within(janela).getByLabelText('Senha atual')).toBeInTheDocument()
    expect(within(janela).getByLabelText('Nova senha')).toBeInTheDocument()
    expect(within(janela).getByLabelText('Confirmar nova senha')).toBeInTheDocument()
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

  it('cada tópico abre e fecha pelo título, e o menu lembra o que foi fechado', async () => {
    const usuario = userEvent.setup()
    localStorage.clear()
    renderizarShell('/fazendas')
    const menu = within(menuLateral())
    const consultas = menu.getByRole('button', { name: 'Consultas' })

    expect(consultas).toHaveAttribute('aria-expanded', 'true')
    await usuario.click(consultas)

    expect(consultas).toHaveAttribute('aria-expanded', 'false')
    expect(
      menu.queryByRole('link', { name: 'Biblioteca agrícola' }),
    ).not.toBeInTheDocument()
    expect(localStorage.getItem('safralogic.menu.topicosFechados')).toBe('["Consultas"]')
    localStorage.clear()
  })

  it('o tópico da página aberta nunca fica fechado', () => {
    localStorage.setItem('safralogic.menu.topicosFechados', '["Cadastros"]')
    renderizarShell('/produtores')
    const menu = within(menuLateral())

    expect(menu.getByRole('button', { name: 'Cadastros' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(menu.getByRole('link', { name: 'Produtores' })).toBeVisible()
    localStorage.clear()
  })

  it('o assistente tem lugar fixo no menu e no cabeçalho, sem botão flutuante', async () => {
    const usuario = userEvent.setup()
    renderizarShell()
    // Os dois existem no DOM; o CSS mostra o do menu no computador e o do cabeçalho no celular.
    const [noMenu, noCabecalho] = screen.getAllByRole('button', { name: 'Assistente' })

    expect(noMenu!.closest('aside')).not.toBeNull()
    expect(noCabecalho!.closest('header')).not.toBeNull()
    expect(noMenu).toHaveAttribute('aria-expanded', 'false')

    await usuario.click(noMenu!)

    expect(noMenu).toHaveAttribute('aria-expanded', 'true')
    expect(noCabecalho).toHaveAttribute('aria-expanded', 'true')
  })
})
