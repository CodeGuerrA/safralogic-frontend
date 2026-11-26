import { describe, expect, it, vi } from 'vitest'
import { render as renderBase, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import type { ColumnDef } from '@tanstack/react-table'
import { TabelaDados } from './TabelaDados'
import type { FiltroDaLista, OrdenacaoDaLista } from './filtrosDaLista'
import { esperarBusca, limparFiltros } from '@/test/filtros'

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
    await esperarBusca()

    expect(screen.queryByText('Boa Vista')).not.toBeInTheDocument()
    expect(screen.getByText('Santa Clara')).toBeInTheDocument()
  })

  it('o cabeçalho é só texto: não há botão de ordenar por clique', () => {
    render(<TabelaDados dados={dados} colunas={colunas} />)

    expect(screen.getByRole('columnheader', { name: 'Nome' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /ordenar/i })).not.toBeInTheDocument()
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
    await esperarBusca()

    expect(screen.queryByText('Nada cadastrado')).not.toBeInTheDocument()
    expect(screen.getByText(/Nada encontrado para/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /limpar busca/i })).toBeInTheDocument()
  })

  it('limpa a busca pelo atalho do estado vazio', async () => {
    const user = userEvent.setup()
    render(<TabelaDados dados={dados} colunas={colunas} />)

    await user.type(screen.getByRole('searchbox'), 'xyz')

    await esperarBusca()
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

  it('só a linha clicável reage ao ponteiro: sem aoClicarLinha nem hrefLinha, não há hover nem active', () => {
    const { unmount } = render(<TabelaDados dados={dados} colunas={colunas} />)
    const semAcao = screen.getByText('Boa Vista').closest('tr') as HTMLElement
    expect(semAcao.className).not.toContain('hover:bg-muted')
    expect(semAcao.className).not.toContain('active:bg-muted')
    expect(semAcao.className).not.toContain('cursor-pointer')
    unmount()

    render(<TabelaDados dados={dados} colunas={colunas} aoClicarLinha={vi.fn()} />)
    const comAcao = screen.getByText('Boa Vista').closest('tr') as HTMLElement
    expect(comAcao.className).toContain('hover:bg-muted')
    expect(comAcao.className).toContain('active:bg-muted')
    expect(comAcao.className).toContain('cursor-pointer')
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

  describe('filtros e ordem', () => {
    interface Item {
      id: number
      nome: string
      fazenda: string
      area: number
    }
    const itens: Item[] = [
      { id: 1, nome: 'Talhão A', fazenda: 'Boa Vista', area: 50 },
      { id: 2, nome: 'Talhão B', fazenda: 'Santa Clara', area: 300 },
      { id: 3, nome: 'Talhão C', fazenda: 'Boa Vista', area: 120 },
    ]
    const colunasItem: ColumnDef<Item, unknown>[] = [
      { accessorKey: 'nome', header: 'Nome' },
      { accessorKey: 'area', header: 'Área' },
    ]
    const filtros = [
      {
        id: 'fazenda',
        rotulo: 'Fazenda',
        todas: 'Todas as fazendas',
        opcoes: [
          { valor: 'Boa Vista', rotulo: 'Boa Vista' },
          { valor: 'Santa Clara', rotulo: 'Santa Clara' },
        ],
        valorDe: (i: Item) => i.fazenda,
      },
    ]
    const ordenacoes = [
      { valor: 'padrao', rotulo: 'Ordem da lista' },
      { valor: 'area-desc', rotulo: 'Maior área', coluna: 'area', decrescente: true },
    ]
    const substantivo = { singular: 'talhão', plural: 'talhões' }

    function Tela() {
      const local = useLocation()
      return (
        <>
          <TabelaDados
            dados={itens}
            colunas={colunasItem}
            filtros={filtros}
            ordenacoes={ordenacoes}
            substantivo={substantivo}
          />
          <p data-testid="url">{local.search}</p>
        </>
      )
    }

    function abrir(url = '/') {
      return renderBase(
        <MemoryRouter initialEntries={[url]}>
          <Tela />
        </MemoryRouter>,
      )
    }

    function nomesNaTela() {
      return screen
        .getAllByRole('row')
        .slice(1)
        .map((l) => within(l).getAllByRole('cell')[0]!.textContent)
    }

    // A barra tem um seletor por campo; o do celular só aparece dentro da gaveta fechada.
    async function escolher(
      user: ReturnType<typeof userEvent.setup>,
      seletor: RegExp,
      opcao: RegExp,
    ) {
      await user.click(screen.getByRole('combobox', { name: seletor }))
      await user.click(await screen.findByRole('option', { name: opcao }))
    }

    it('filtrar por fazenda reduz a lista, escreve "N de M" e limpar volta tudo', async () => {
      const user = userEvent.setup()
      abrir()

      await escolher(user, /^Fazenda:/, /Santa Clara/)

      expect(nomesNaTela()).toEqual(['Talhão B'])
      expect(screen.getByText('Mostrando 1 de 3 talhões')).toBeInTheDocument()

      await limparFiltros(user)

      expect(nomesNaTela()).toHaveLength(3)
      expect(screen.queryByText(/Mostrando \d+ de 3 talhões/)).not.toBeInTheDocument()
    })

    it('ordenar por maior área muda a ordem', async () => {
      const user = userEvent.setup()
      abrir()
      expect(nomesNaTela()).toEqual(['Talhão A', 'Talhão B', 'Talhão C'])

      await escolher(user, /Ordenar por/, /Maior área/)

      expect(nomesNaTela()).toEqual(['Talhão B', 'Talhão C', 'Talhão A'])
    })

    it('o filtro vai para a URL e volta dela', async () => {
      const user = userEvent.setup()
      const { unmount } = abrir()
      await escolher(user, /^Fazenda:/, /Boa Vista/)
      expect(screen.getByTestId('url')).toHaveTextContent('fazenda=Boa+Vista')
      unmount()

      abrir('/?fazenda=Boa+Vista&ordem=area-desc')

      expect(nomesNaTela()).toEqual(['Talhão C', 'Talhão A'])
      expect(screen.getByRole('combobox', { name: /^Fazenda:/ })).toHaveTextContent(
        'Boa Vista',
      )
    })

    it('ignora valor de filtro que não existe na URL', () => {
      abrir('/?fazenda=Inexistente')

      expect(nomesNaTela()).toHaveLength(3)
    })

    it('sem resultado, diz quais filtros estão ativos e oferece limpar', async () => {
      const user = userEvent.setup()
      abrir('/?fazenda=Santa+Clara')
      await user.type(screen.getByRole('searchbox'), 'zzz')
      await esperarBusca()

      expect(screen.getByText('Nenhum talhão com esses filtros')).toBeInTheDocument()
      expect(
        screen.getByText('Filtros ativos: Fazenda: Santa Clara.'),
      ).toBeInTheDocument()

      await user.click(screen.getAllByRole('button', { name: /limpar filtros/i })[0]!)

      expect(nomesNaTela()).toHaveLength(3)
    })
  })
})

describe('TabelaDados: prefixo de URL, filtro por sobreposição e filtro do servidor', () => {
  const lista: Linha[] = [
    { id: 1, nome: 'Boa Vista', area: 300 },
    { id: 2, nome: 'Santa Clara', area: 120 },
    { id: 3, nome: 'Alvorada', area: 750 },
  ]
  const grande: FiltroDaLista<Linha> = {
    id: 'porte',
    rotulo: 'Porte',
    todas: 'Todos os portes',
    opcoes: [
      { valor: 'ate-300', rotulo: 'Até 300' },
      { valor: 'ate-800', rotulo: 'Até 800' },
    ],
    // As opções se sobrepõem: o item entra em mais de uma.
    passa: (l, valor) => l.area <= (valor === 'ate-300' ? 300 : 800),
  }
  const porNome: OrdenacaoDaLista<Linha> = {
    valor: 'nome',
    rotulo: 'Nome A–Z',
    comparar: (a, b) => a.nome.localeCompare(b.nome),
  }
  const original: OrdenacaoDaLista<Linha> = { valor: 'lista', rotulo: 'Ordem da lista' }
  const filtros = [grande]
  const ordens = [original, porNome]

  const nomes = (tabela = 0) =>
    within(screen.getAllByRole('table')[tabela]!)
      .getAllByRole('row')
      .slice(1)
      .map((l) => within(l).getAllByRole('cell')[0]!.textContent)

  function Url() {
    return <p data-testid="url">{useLocation().search}</p>
  }

  it('duas tabelas na mesma página guardam o filtro com prefixos diferentes', async () => {
    const user = userEvent.setup()
    renderBase(
      <MemoryRouter>
        <TabelaDados
          dados={lista}
          colunas={colunas}
          filtros={filtros}
          ordenacoes={ordens}
          chaveUrl="a"
        />
        <TabelaDados
          dados={lista}
          colunas={colunas}
          filtros={filtros}
          ordenacoes={ordens}
          chaveUrl="b"
        />
        <Url />
      </MemoryRouter>,
    )

    await user.click(screen.getAllByRole('combobox', { name: /^Porte:/ })[0]!)
    await user.click(await screen.findByRole('option', { name: /Até 300/ }))

    expect(nomes(0)).toEqual(['Boa Vista', 'Santa Clara'])
    expect(nomes(1)).toHaveLength(3)
    const url = screen.getByTestId('url').textContent ?? ''
    expect(url).toContain('a-porte=ate-300')
    expect(url).not.toMatch(/[?&](b-)?porte=/)

    await user.type(screen.getAllByRole('searchbox')[1]!, 'Alv')

    await esperarBusca()

    await esperarBusca()
    expect(screen.getByTestId('url').textContent).toContain('b-q=Alv')
    expect(nomes(0)).toHaveLength(2)
    expect(nomes(1)).toEqual(['Alvorada'])
  })

  it('sem prefixo a URL continua a de sempre', async () => {
    const user = userEvent.setup()
    renderBase(
      <MemoryRouter>
        <TabelaDados
          dados={lista}
          colunas={colunas}
          filtros={filtros}
          ordenacoes={ordens}
        />
        <Url />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('combobox', { name: /^Porte:/ }))
    await user.click(await screen.findByRole('option', { name: /Até 800/ }))

    expect(screen.getByTestId('url').textContent).toBe('?porte=ate-800')
  })

  it('filtro por sobreposição conta cada opção e a ordem própria reordena', async () => {
    const user = userEvent.setup()
    renderBase(
      <MemoryRouter>
        <TabelaDados
          dados={lista}
          colunas={colunas}
          filtros={filtros}
          ordenacoes={ordens}
        />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('combobox', { name: /^Porte:/ }))
    expect(
      await screen.findByRole('option', { name: /Até 300.*\(2\)/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Até 800.*\(3\)/ })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.click(screen.getByRole('combobox', { name: /Ordenar por/ }))
    await user.click(await screen.findByRole('option', { name: 'Nome A–Z' }))

    expect(nomes()).toEqual(['Alvorada', 'Boa Vista', 'Santa Clara'])
  })

  it('com `controle`, não filtra os dados, não conta e entrega a escolha à tela', async () => {
    const user = userEvent.setup()
    const aoMudar = vi.fn()
    const aoLimpar = vi.fn()
    renderBase(
      <MemoryRouter>
        <TabelaDados
          dados={lista}
          colunas={colunas}
          filtros={filtros}
          rodape={<p>rodapé do servidor</p>}
          controle={{ valores: { porte: 'ate-300' }, aoMudar, aoLimpar }}
        />
      </MemoryRouter>,
    )

    // O servidor já filtrou: a tabela mostra tudo o que recebeu.
    expect(nomes()).toHaveLength(3)
    expect(screen.queryByText(/ de 3/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: /Ordenar por/ }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: /^Porte:/ }))
    expect(screen.queryByRole('option', { name: /\(\d+\)/ })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('option', { name: 'Até 800' }))
    expect(aoMudar).toHaveBeenCalledWith('porte', 'ate-800')

    // Um filtro só: a ficha dele tira o filtro; "Limpar filtros" aparece com 2 ou mais.
    await user.click(screen.getByRole('button', { name: /^Remover filtro Porte/ }))
    expect(aoMudar).toHaveBeenCalledWith('porte', '')
    expect(screen.queryByRole('button', { name: /^limpar filtros$/i })).toBeNull()
  })

  it('com `controle` e filtro ativo, página vazia mostra "Limpar filtros" em vez de sumir com a barra', async () => {
    const user = userEvent.setup()
    const aoLimpar = vi.fn()
    renderBase(
      <MemoryRouter>
        <TabelaDados
          dados={[]}
          colunas={colunas}
          filtros={filtros}
          vazio={{ titulo: 'Nada ainda', descricao: '' }}
          rodape={null}
          controle={{ valores: { porte: 'ate-300' }, aoMudar: vi.fn(), aoLimpar }}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText(/Nenhum.* com esses filtros/)).toBeInTheDocument()
    expect(screen.queryByText('Nada ainda')).not.toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: /limpar filtros/i }).at(-1)!)
    expect(aoLimpar).toHaveBeenCalled()
  })
})
