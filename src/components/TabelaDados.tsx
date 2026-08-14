import { useState, type ReactNode } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { motion } from 'motion/react'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Inbox,
  Search,
  SearchX,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

interface TabelaDadosProps<T> {
  dados: T[] | undefined
  colunas: ColumnDef<T, unknown>[]
  carregando?: boolean
  /** Texto do campo de busca — vale dizer o que dá para buscar. */
  placeholderBusca?: string
  /** Mostrado quando não existe nenhum registro (diferente de busca sem resultado). */
  vazio?: { titulo: string; descricao: string; acao?: ReactNode }
  aoClicarLinha?: (item: T) => void
  porPagina?: number
  /** Célula de ações fixada ao fim da linha (ver AcoesLinha). */
  acoes?: (item: T) => ReactNode
}

/**
 * Tabela de dados reusável: busca global, ordenação por coluna e paginação.
 *
 * Base adaptada do catálogo 21st.dev ("Table with Filters", TanStack Table) para
 * os tokens deste projeto. Existe para ser escrita UMA vez e servir Produtores,
 * Fazendas, Talhões, Biblioteca e Relatórios — é o que torna a semana 2 viável.
 *
 * Distingue os dois vazios, que o sistema anterior tratava igual: "não há
 * registro nenhum" pede uma ação de cadastro; "a busca não achou" pede para
 * limpar o filtro. Dar a mensagem errada faz o usuário achar que perdeu dados.
 */
export function TabelaDados<T>({
  dados,
  colunas,
  carregando = false,
  placeholderBusca = 'Buscar...',
  vazio,
  aoClicarLinha,
  porPagina = 10,
  acoes,
}: TabelaDadosProps<T>) {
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

  // Estado vazio de verdade: nunca houve registro.
  if (semRegistroNenhum && vazio) {
    return (
      <div className="border-border bg-card grid min-h-[45vh] place-items-center rounded-xl border border-dashed">
        <div className="max-w-sm px-6 text-center">
          <span className="bg-muted text-muted-foreground mx-auto grid size-12 place-items-center rounded-xl">
            <Inbox className="size-6" aria-hidden />
          </span>
          <h3 className="mt-4 font-semibold">{vazio.titulo}</h3>
          <p className="text-muted-foreground mt-1.5 text-sm">{vazio.descricao}</p>
          {vazio.acao && <div className="mt-5">{vazio.acao}</div>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={placeholderBusca}
            className="pl-9"
            aria-label={placeholderBusca}
          />
        </div>

        {/* Retorno imediato do filtro: sem isto o usuário digita e não sabe se pegou algo. */}
        {busca && (
          <p className="text-muted-foreground text-sm" role="status">
            {tabela.getFilteredRowModel().rows.length} de {dados?.length ?? 0}
          </p>
        )}
      </div>

      <div className="border-border bg-card overflow-hidden rounded-xl border shadow-sm">
        <Table>
          <TableHeader>
            {tabela.getHeaderGroups().map((grupo) => (
              <TableRow key={grupo.id} className="bg-muted/40 hover:bg-muted/40">
                {grupo.headers.map((header) => {
                  const ordenavel = header.column.getCanSort()
                  const direcao = header.column.getIsSorted()
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : ordenavel ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="hover:text-foreground flex items-center gap-1.5 transition-colors"
                          aria-label={`Ordenar por ${String(header.column.columnDef.header)}`}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          {direcao === 'asc' ? (
                            <ArrowUp className="size-3.5" aria-hidden />
                          ) : direcao === 'desc' ? (
                            <ArrowDown className="size-3.5" aria-hidden />
                          ) : (
                            <ChevronsUpDown className="size-3.5 opacity-40" aria-hidden />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  )
                })}
                {acoes && <TableHead className="w-12" aria-label="Ações" />}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {carregando &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`esqueleto-${i}`}>
                  {colunas.map((_coluna, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full max-w-40" />
                    </TableCell>
                  ))}
                  {acoes && (
                    <TableCell>
                      <Skeleton className="size-8 rounded-lg" />
                    </TableCell>
                  )}
                </TableRow>
              ))}

            {!carregando &&
              linhas.map((linha, i) => (
                <motion.tr
                  key={linha.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i * 0.02, 0.2) }}
                  onClick={
                    aoClicarLinha ? () => aoClicarLinha(linha.original) : undefined
                  }
                  className={cn(
                    'border-border hover:bg-muted/60 border-b transition-colors',
                    aoClicarLinha && 'cursor-pointer',
                  )}
                >
                  {linha.getVisibleCells().map((celula) => (
                    <TableCell key={celula.id}>
                      {flexRender(celula.column.columnDef.cell, celula.getContext())}
                    </TableCell>
                  ))}
                  {acoes && (
                    <TableCell className="w-12 text-right">
                      {acoes(linha.original)}
                    </TableCell>
                  )}
                </motion.tr>
              ))}

            {/* Busca sem resultado: outro problema, outra saída. */}
            {buscaSemResultado && (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={colunas.length + (acoes ? 1 : 0)}
                  className="py-12 text-center"
                >
                  <SearchX
                    className="text-muted-foreground mx-auto size-8 opacity-50"
                    aria-hidden
                  />
                  <p className="mt-3 text-sm font-medium">
                    Nada encontrado para “{busca}”
                  </p>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => setBusca('')}
                    className="mt-1"
                  >
                    Limpar busca
                  </Button>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {tabela.getPageCount() > 1 && (
        <div className="flex items-center justify-between gap-4">
          <p className="text-muted-foreground text-sm">
            Página <strong>{tabela.getState().pagination.pageIndex + 1}</strong> de{' '}
            <strong>{tabela.getPageCount()}</strong> · {linhas.length} de{' '}
            {tabela.getFilteredRowModel().rows.length} registros
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => tabela.previousPage()}
              disabled={!tabela.getCanPreviousPage()}
            >
              <ChevronLeft aria-hidden />
              Anterior
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => tabela.nextPage()}
              disabled={!tabela.getCanNextPage()}
            >
              Próxima
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
