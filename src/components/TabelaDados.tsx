import { useState, type MouseEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, Inbox, Search, SearchX } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useMoldura } from '@/components/ui/superficie'
import { cn } from '@/lib/utils'
import { Aviso } from '@/components/Aviso'
import { Paginacao } from '@/components/Paginacao'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /**
     * No celular a linha vira um bloco: a 1ª coluna é o título e as outras aparecem
     * embaixo, menores. "oculta" tira a coluna do celular (dado que só cabe no
     * computador, como o e-mail ao lado do telefone).
     */
    celular?: 'oculta'
  }
}

function IconeOrdenacao({ direcao }: { readonly direcao: false | 'asc' | 'desc' }) {
  if (direcao === 'asc') return <ArrowUp className="size-3.5" aria-hidden />
  if (direcao === 'desc') return <ArrowDown className="size-3.5" aria-hidden />
  return <ChevronsUpDown className="size-3.5 opacity-40" aria-hidden />
}

interface TabelaDadosProps<T> {
  readonly dados: T[] | undefined
  readonly colunas: ColumnDef<T, unknown>[]
  readonly carregando?: boolean
  /** Texto do campo de busca — vale dizer o que dá para buscar. */
  readonly placeholderBusca?: string
  /** Mostrado quando não existe nenhum registro (diferente de busca sem resultado). */
  readonly vazio?: { titulo: string; descricao: string; acao?: ReactNode }
  /** Endereço da ficha do registro: a 1ª coluna vira link, que o teclado alcança. */
  readonly hrefLinha?: (item: T) => string
  /** Ação ao escolher a linha quando ela não leva a outra página (ex.: abrir uma prévia). */
  readonly aoClicarLinha?: (item: T) => void
  readonly porPagina?: number
  /** Célula de ações fixada ao fim da linha (ver AcoesLinha). */
  readonly acoes?: (item: T) => ReactNode
  /** No celular, alinha as outras colunas com o nome quando a 1ª tem avatar. */
  readonly recuoCelular?: boolean
  /** Botões na linha da busca, à direita (a ação da aba, quando a tabela ocupa a aba sozinha). */
  readonly ferramentas?: ReactNode
}

/*
 * No celular a mesma tabela vira lista de blocos só com CSS (max-md:), sem cabeçalho
 * (ordenar fica para o computador: botão escondido e alcançável pelo Tab confunde). Os papéis
 * ARIA ficam explícitos porque trocar o display de <tr>/<td> faz alguns navegadores
 * esquecerem que aquilo é tabela.
 */
const LINHA_CELULAR =
  'max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-3 max-md:gap-y-0.5 max-md:px-4 max-md:py-3'

const LINHAS_ESQUELETO = [
  'esqueleto-1',
  'esqueleto-2',
  'esqueleto-3',
  'esqueleto-4',
  'esqueleto-5',
]

/** Clique numa célula com link ou botão já é tratado por eles. */
function cliqueEmControle(evento: MouseEvent) {
  return (evento.target as Element).closest('a, button, [role="menuitem"]') !== null
}

/**
 * Tabela de dados reusável: busca global, ordenação por coluna e paginação.
 *
 * Base adaptada do catálogo 21st.dev ("Table with Filters", TanStack Table) para
 * os tokens deste projeto. Serve Produtores, Fazendas, Talhões, Biblioteca e
 * Relatórios.
 *
 * Distingue os dois vazios: "não há registro nenhum" pede uma ação de cadastro;
 * "a busca não achou" pede para limpar o filtro. Dar a mensagem errada faz o
 * usuário achar que perdeu dados.
 */
export function TabelaDados<T>({
  dados,
  colunas,
  carregando = false,
  placeholderBusca = 'Buscar...',
  vazio,
  hrefLinha,
  aoClicarLinha,
  porPagina = 10,
  acoes,
  recuoCelular = false,
  ferramentas,
}: TabelaDadosProps<T>) {
  const navigate = useNavigate()
  const moldura = useMoldura()
  const [busca, setBusca] = useState('')
  const [ordenacao, setOrdenacao] = useState<SortingState>([])

  const tabela = useReactTable({
    data: dados ?? [],
    columns: colunas,
    state: { globalFilter: busca, sorting: ordenacao },
    onGlobalFilterChange: setBusca,
    onSortingChange: setOrdenacao,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: porPagina } },
  })

  const linhas = tabela.getRowModel().rows
  const semRegistroNenhum = !carregando && (dados?.length ?? 0) === 0
  const buscaSemResultado = !carregando && !semRegistroNenhum && linhas.length === 0
  const totalFiltrado = tabela.getFilteredRowModel().rows.length
  const escolherLinha = hrefLinha ? (item: T) => navigate(hrefLinha(item)) : aoClicarLinha

  // Estado vazio de verdade: nunca houve registro.
  if (semRegistroNenhum && vazio) {
    const aviso = (
      <Aviso
        icone={Inbox}
        titulo={vazio.titulo}
        texto={vazio.descricao}
        acao={vazio.acao}
      />
    )
    if (!ferramentas) return aviso
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-end gap-2">{ferramentas}</div>
        {aviso}
      </div>
    )
  }

  function conteudoPrincipal(item: T, conteudo: ReactNode) {
    const classe =
      'focus-visible:ring-ring rounded-controle -mx-1 block max-w-full min-w-0 px-1 text-left focus-visible:ring-2 focus-visible:outline-none max-lg:min-h-11 max-lg:content-center'
    if (hrefLinha) {
      return (
        <Link to={hrefLinha(item)} className={classe} data-principal>
          {conteudo}
        </Link>
      )
    }
    if (aoClicarLinha) {
      return (
        <button
          type="button"
          onClick={() => aoClicarLinha(item)}
          className={classe}
          data-principal
        >
          {conteudo}
        </button>
      )
    }
    return conteudo
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={placeholderBusca}
            className="text-corpo rounded-controle pl-10"
            aria-label={placeholderBusca}
          />
        </div>

        {/* Retorno imediato do filtro: sem isto o usuário digita e não sabe se pegou algo. */}
        {busca && (
          <output className="text-meta text-muted-foreground">
            {totalFiltrado} de {dados?.length ?? 0}
          </output>
        )}

        {ferramentas && (
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {ferramentas}
          </div>
        )}
      </div>

      {buscaSemResultado ? (
        <Aviso
          icone={SearchX}
          titulo={`Nada encontrado para “${busca}”`}
          texto="Confira a grafia ou busque por outra parte do nome."
          acao={
            <Button variant="secondary" onClick={() => setBusca('')}>
              Limpar busca
            </Button>
          }
        />
      ) : (
        <div className={cn(moldura, 'overflow-hidden')}>
          <div className="relative w-full md:overflow-x-auto">
            {/* Abaixo de 1024 px o uso é por toque: link e botão das células (e-mail, ações)
                ganham 44 px de altura. A coluna principal tem a própria regra. */}
            <table
              role="table"
              className="text-corpo w-full max-md:block max-lg:[&_td_:is(a,button):not([data-principal])]:inline-flex max-lg:[&_td_:is(a,button):not([data-principal])]:min-h-11 max-lg:[&_td_:is(a,button):not([data-principal])]:min-w-11 max-lg:[&_td_:is(a,button):not([data-principal])]:items-center max-lg:[&_td_:is(a,button):not([data-principal])]:justify-center"
            >
              <thead role="rowgroup" className="max-md:hidden">
                {tabela.getHeaderGroups().map((grupo) => (
                  <tr role="row" key={grupo.id} className="border-border border-b">
                    {grupo.headers.map((header) => {
                      const ordenavel = header.column.getCanSort()
                      let conteudo: ReactNode = null
                      if (!header.isPlaceholder) {
                        const rotulo = flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                        conteudo = ordenavel ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="hover:text-foreground flex items-center gap-1.5 transition-colors max-lg:min-h-11"
                            aria-label={`Ordenar por ${String(header.column.columnDef.header)}`}
                          >
                            {rotulo}
                            <IconeOrdenacao direcao={header.column.getIsSorted()} />
                          </button>
                        ) : (
                          rotulo
                        )
                      }
                      return (
                        <th
                          role="columnheader"
                          key={header.id}
                          className="text-meta text-muted-foreground h-11 px-4 text-left align-middle font-medium"
                        >
                          {conteudo}
                        </th>
                      )
                    })}
                    {acoes && (
                      <th role="columnheader" className="w-14">
                        <span className="sr-only">Ações</span>
                      </th>
                    )}
                  </tr>
                ))}
              </thead>

              <tbody role="rowgroup" className="divide-border divide-y max-md:block">
                {carregando &&
                  LINHAS_ESQUELETO.map((chave) => (
                    <tr role="row" key={chave} className={LINHA_CELULAR}>
                      {tabela.getVisibleLeafColumns().map((coluna) => (
                        <td
                          role="cell"
                          key={coluna.id}
                          className="px-4 py-3.5 max-md:p-0"
                        >
                          <Skeleton className="h-4 w-full max-w-40" />
                        </td>
                      ))}
                      {acoes && <td role="cell" className="max-md:hidden" />}
                    </tr>
                  ))}

                {!carregando &&
                  linhas.map((linha) => {
                    const celulas = linha.getVisibleCells()
                    const visiveisNoCelular = celulas.filter(
                      (c) => c.column.columnDef.meta?.celular !== 'oculta',
                    ).length
                    return (
                      <tr
                        role="row"
                        key={linha.id}
                        onClick={
                          escolherLinha
                            ? (e) => {
                                if (!cliqueEmControle(e)) escolherLinha(linha.original)
                              }
                            : undefined
                        }
                        className={cn(
                          'hover:bg-muted/50 transition-colors',
                          escolherLinha && 'cursor-pointer',
                          LINHA_CELULAR,
                        )}
                      >
                        {celulas.map((celula, i) => {
                          const conteudo = flexRender(
                            celula.column.columnDef.cell,
                            celula.getContext(),
                          )
                          return (
                            <td
                              role="cell"
                              key={celula.id}
                              className={cn(
                                'px-4 py-3 align-middle max-md:col-start-1 max-md:min-w-0 max-md:p-0',
                                i === 0
                                  ? 'max-md:font-medium'
                                  : 'max-md:text-meta max-md:text-muted-foreground',
                                i > 0 && recuoCelular && 'max-md:pl-13',
                                celula.column.columnDef.meta?.celular === 'oculta' &&
                                  'max-md:hidden',
                              )}
                            >
                              {i === 0
                                ? conteudoPrincipal(linha.original, conteudo)
                                : conteudo}
                            </td>
                          )
                        })}
                        {acoes && (
                          <td
                            role="cell"
                            className="w-14 px-2 text-right max-md:col-start-2 max-md:row-start-1 max-md:self-center max-md:p-0"
                            style={{ gridRowEnd: `span ${visiveisNoCelular}` }}
                          >
                            {acoes(linha.original)}
                          </td>
                        )}
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Paginacao
        pagina={tabela.getState().pagination.pageIndex}
        totalPaginas={tabela.getPageCount()}
        resumo={`mostrando ${linhas.length} de ${totalFiltrado}`}
        aoAnterior={() => tabela.previousPage()}
        aoProxima={() => tabela.nextPage()}
      />
    </div>
  )
}
