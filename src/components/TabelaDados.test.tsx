import { describe, expect, it, vi } from 'vitest'
import { render as renderBase, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import type { ColumnDef } from '@tanstack/react-table'
import { TabelaDados } from './TabelaDados'

interface Linha {
  id: number
  nome: string
  area: number
}

const colunas: ColumnDef<Linha, unknown>[] = [
  { accessorKey: 'nome', header: 'Nome' },
  { accessorKey: 'area', header: 'Área' },
]

const dados: Linha[] = [
  { id: 1, nome: 'Boa Vista', area: 300 },
  { id: 2, nome: 'Santa Clara', area: 120 },
  { id: 3, nome: 'Alvorada', area: 750 },
]

// A tabela usa o roteador (links das linhas); cada teste roda dentro de um.
function render(ui: ReactElement) {
  return renderBase(ui, { wrapper: MemoryRouter })
}

describe('TabelaDados', () => {
  it('filtra pela busca global', async () => {
    const user = userEvent.setup()
    render(<TabelaDados dados={dados} colunas={colunas} />)

    expect(screen.getByText('Boa Vista')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox'), 'clara')

    expect(screen.queryByText('Boa Vista')).not.toBeInTheDocument()
    expect(screen.getByText('Santa Clara')).toBeInTheDocument()
  })

  it('ordena ao clicar no cabeçalho', async () => {
    const user = userEvent.setup()
    render(<TabelaDados dados={dados} colunas={colunas} />)

    await user.click(screen.getByRole('button', { name: /ordenar por nome/i }))

    const linhas = screen.getAllByRole('row').slice(1) // pula o cabeçalho
    expect(within(linhas[0]!).getByText('Alvorada')).toBeInTheDocument()
  })

  it('separa "nunca teve registro" de "busca não achou"', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <TabelaDados
        dados={[]}
        colunas={colunas}
        vazio={{ titulo: 'Nada cadastrado', descricao: 'Cadastre o primeiro.' }}
      />,
    )

    // Sem registro nenhum: convida a cadastrar.
    expect(screen.getByText('Nada cadastrado')).toBeInTheDocument()

    // Com registros, mas busca sem resultado: convida a limpar o filtro.
    rerender(
      <TabelaDados
        dados={dados}
        colunas={colunas}
        vazio={{ titulo: 'Nada cadastrado', descricao: 'Cadastre o primeiro.' }}
      />,
    )
    await user.type(screen.getByRole('searchbox'), 'xyz-inexistente')

    expect(screen.queryByText('Nada cadastrado')).not.toBeInTheDocument()
    expect(screen.getByText(/Nada encontrado para/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /limpar busca/i })).toBeInTheDocument()
  })

  it('limpa a busca pelo atalho do estado vazio', async () => {
    const user = userEvent.setup()
    render(<TabelaDados dados={dados} colunas={colunas} />)

    await user.type(screen.getByRole('searchbox'), 'xyz')
    await user.click(screen.getByRole('button', { name: /limpar busca/i }))

    expect(screen.getByText('Boa Vista')).toBeInTheDocument()
  })

  it('pagina e avisa quantos registros existem', async () => {
    const user = userEvent.setup()
    const muitos = Array.from({ length: 12 }, (_, i) => ({
      id: i,
      nome: `Fazenda ${i}`,
      area: i,
    }))
    render(<TabelaDados dados={muitos} colunas={colunas} porPagina={10} />)

    expect(screen.getByText('Fazenda 0')).toBeInTheDocument()
    expect(screen.queryByText('Fazenda 11')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /próxima/i }))
    expect(screen.getByText('Fazenda 11')).toBeInTheDocument()
  })

  it('avisa a linha clicada', async () => {
    const user = userEvent.setup()
    const aoClicar = vi.fn()
    render(<TabelaDados dados={dados} colunas={colunas} aoClicarLinha={aoClicar} />)

    await user.click(screen.getByText('Santa Clara'))

    expect(aoClicar).toHaveBeenCalledWith(dados[1])
  })

  it('mostra esqueleto enquanto carrega', () => {
    const { container } = render(
      <TabelaDados dados={undefined} colunas={colunas} carregando />,
    )
    expect(container.querySelectorAll('.pulsa').length).toBeGreaterThan(0)
  })

  it('com hrefLinha, a 1ª coluna é um link que o teclado alcança', async () => {
    const user = userEvent.setup()
    renderBase(
      <MemoryRouter initialEntries={['/lista']}>
        <Routes>
          <Route
            path="/lista"
            element={
              <TabelaDados
                dados={dados}
                colunas={colunas}
                hrefLinha={(l) => `/itens/${l.id}`}
              />
            }
          />
          <Route path="/itens/:id" element={<p>ficha aberta</p>} />
        </Routes>
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'Santa Clara' })
    expect(link).toHaveAttribute('href', '/itens/2')
    link.focus()
    await user.keyboard('{Enter}')

    expect(screen.getByText('ficha aberta')).toBeInTheDocument()
  })

  it('clicar em outra célula da linha também abre a ficha', async () => {
    const user = userEvent.setup()
    renderBase(
      <MemoryRouter initialEntries={['/lista']}>
        <Routes>
          <Route
            path="/lista"
            element={
              <TabelaDados
                dados={dados}
                colunas={colunas}
                hrefLinha={(l) => `/itens/${l.id}`}
              />
            }
          />
          <Route path="/itens/:id" element={<p>ficha aberta</p>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(screen.getByText('120'))

    expect(screen.getByText('ficha aberta')).toBeInTheDocument()
  })
})
