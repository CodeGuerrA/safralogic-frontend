import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react'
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
import { Inbox, Search, SearchX } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useMoldura } from '@/components/ui/moldura'
import { cn } from '@/lib/utils'
import { Aviso } from '@/components/Aviso'
import { Paginacao } from '@/components/Paginacao'
import { BarraDeFiltros } from '@/components/BarraDeFiltros'
import { plural } from '@/lib/formatadores'
import {
  aplicarFiltros,
  nomeNaUrl,
  valoresValidos,
  type FiltroDaLista,
  type OrdenacaoDaLista,
  type ValoresDosFiltros,
} from '@/components/filtrosDaLista'
import { useEstadoNaUrl } from '@/components/useFiltrosNaUrl'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /**
     * No celular a linha vira um bloco: a 1ª coluna é o título e as outras aparecem
     * embaixo, menores. "oculta" tira a coluna do celular (dado que só cabe no
     * computador, como o e-mail ao lado do telefone).
     */
    celular?: 'oculta'
    /**
     * "xl" mostra a coluna só a partir de 1280 px (e nunca no celular): dado que se deduz de
     * outra coluna, como o produtor ao lado da fazenda, sai antes de a tabela rolar para o lado.
     */
    aPartirDe?: 'xl'
  }
}

interface TabelaDadosProps<T> {
  readonly dados: T[] | undefined
  readonly colunas: ColumnDef<T, unknown>[]
  readonly carregando?: boolean
  /** Texto do campo de busca: curto, para caber inteiro em 320 px (ver `rotuloBusca` para dizer o que dá para buscar). */
  readonly placeholderBusca?: string
  /** Nome do campo para o leitor de tela, com o que dá para buscar; sem ele vale o `placeholderBusca`. */
  readonly rotuloBusca?: string
  /** Mostrado quando não existe nenhum registro (diferente de busca sem resultado). */
  readonly vazio?: { titulo: string; descricao: string; acao?: ReactNode }
  /** Endereço da ficha do registro: a 1ª coluna vira link, que o teclado alcança. */
  readonly hrefLinha?: (item: T) => string
  /** Ação ao escolher a linha quando ela não leva a outra página (ex.: abrir uma prévia). */
  readonly aoClicarLinha?: (item: T) => void
  readonly porPagina?: number
  /** Célula de ações fixada ao fim da linha (ver AcoesLinha). */
  readonly acoes?: (item: T) => ReactNode
  /**
   * A linha em exibição (a safra aberta na ficha, por exemplo): ganha o fundo de seleção e
   * `aria-current`. O estado também vai escrito na própria linha (selo "Em exibição"), porque
   * cor sozinha não basta.
   */
  readonly linhaAtual?: (item: T) => boolean
  /** No celular, alinha as outras colunas com o nome quando a 1ª tem avatar. */
  readonly recuoCelular?: boolean
  /** Botões na linha da busca, à direita (a ação da aba, quando a tabela ocupa a aba sozinha). */
  readonly ferramentas?: ReactNode
  /**
   * Um seletor por campo ("Fazenda: Boa Vista"), na caixa da lista. Com `filtros` ou
   * `ordenacoes`, busca, filtros e ordem vão para a URL (?q=&fazenda=&ordem=) e a
   * pessoa os encontra ao voltar da ficha. A lista deve ser memorizada (useMemo).
   */
  readonly filtros?: readonly FiltroDaLista<T>[]
  /** Opções do "Ordenar por"; a primeira é a ordem que a tela já entrega. */
  readonly ordenacoes?: readonly OrdenacaoDaLista<T>[]
  /**
   * Prefixo dos parâmetros na URL ("op" vira ?op-q=&op-tipo=&op-ordem=). Obrigatório quando
   * há mais de uma lista com filtro na mesma página (as abas do talhão); sem ele, o nome
   * é o de sempre (?q=&tipo=&ordem=).
   */
  readonly chaveUrl?: string
  /**
   * Lista que o servidor filtra (junto com `rodape`): a tela guarda os valores (ver
   * `useFiltrosNaUrl`) e os leva à consulta; a tabela só mostra a barra, sem filtrar `dados`
   * nem contar opções (ela só enxerga uma página).
   */
  readonly controle?: {
    readonly valores: ValoresDosFiltros
    readonly aoMudar: (id: string, valor: string) => void
    readonly aoLimpar: () => void
    /** Total que o servidor achou, para o "Ver N resultados" da gaveta no celular. */
    readonly total?: number
  }
  /** O que a lista conta, para escrever "3 de 12 talhões". */
  readonly substantivo?: {
    readonly singular: string
    readonly plural: string
    /** "Nenhuma operação com esses filtros": concorda com o gênero. */
    readonly feminino?: boolean
  }
  /**
   * Lista paginada no servidor: `dados` já é a página. Esconde a busca (ela só enxergaria
   * a página) e troca o rodapé pelo da tela. Os filtros da tela entram em `ferramentas`.
   */
  readonly rodape?: ReactNode
}

/*
 * No celular a mesma tabela vira lista de blocos só com CSS (max-md:), sem cabeçalho
 * (ordenar fica para o computador: botão escondido e alcançável pelo Tab confunde). Os papéis
 * ARIA ficam explícitos porque trocar o display de <tr>/<td> faz alguns navegadores
 * esquecerem que aquilo é tabela.
 */
// Sem recuo próprio: dentro da Superficie a caixa já recua, o bloco começa na borda da
// busca e o primeiro e o último encostam no recuo da caixa (16 px dos dois lados do filete).
// Fora dela (moldura própria), a linha ganha max-md:px-4 onde é usada.
const LINHA_CELULAR =
  'max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-3 max-md:gap-y-0.5 max-md:py-3'

/*
 * Sangria da linha (Carlos, 16/11/2026: "o campo selecionado muito desalinhado e feio"): o fundo de
 * hover e de seleção avança 12 px para fora do texto, nos dois lados, e o filete acompanha o mesmo
 * limite. O texto não se mexe: a caixa da tabela recua -12 px e a 1ª e a última célula devolvem os 12 px
 * como recuo. Assim cabeçalho, filetes, fundo e botão de ação fecham nas mesmas bordas, em toda tabela.
 * Dentro da moldura própria (sem Superficie) não há sangria: o cartão já corta nas bordas.
 */
const SANGRIA = '-mx-1 sm:-mx-3'
/** O mesmo avanço no filete de cima da tabela e no recuo das linhas em bloco do celular. */
const SANGRIA_FILETE = '-mx-1 px-1 sm:-mx-3 sm:px-3'
const RECUO_DA_LINHA_CELULAR = 'max-md:px-1 sm:max-md:px-3'
const FUNDO_DA_LINHA = 'hover:bg-muted/60'
const FUNDO_DA_LINHA_ATUAL = 'bg-primary-subtle'

/** Espera depois da última tecla antes de filtrar (nem a cada letra, nem lento demais). */
const ESPERA_DA_BUSCA_MS = 300

const LINHAS_ESQUELETO = [
  'esqueleto-1',
  'esqueleto-2',
  'esqueleto-3',
  'esqueleto-4',
  'esqueleto-5',
]

/** "Nenhuma operação com esses filtros" (concorda com o gênero); sem o nome da coisa, "Nenhum resultado". */
function tituloSemResultado(
  substantivo: TabelaDadosProps<unknown>['substantivo'],
): string {
  if (!substantivo) return 'Nenhum resultado com esses filtros'
  return `${substantivo.feminino ? 'Nenhuma' : 'Nenhum'} ${substantivo.singular} com esses filtros`
}

/** Clique numa célula com link ou botão já é tratado por eles. */
function cliqueEmControle(evento: MouseEvent) {
  return (evento.target as Element).closest('a, button, [role="menuitem"]') !== null
}

/**
 * Tabela de dados reusável: busca, filtros e ordem (opcionais) e paginação. O cabeçalho é só texto: a ordem se escolhe no "Ordenar por".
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
  rotuloBusca,
  vazio,
  hrefLinha,
  aoClicarLinha,
  porPagina = 10,
  acoes,
  linhaAtual,
  recuoCelular = false,
  ferramentas,
  filtros,
  ordenacoes,
  chaveUrl,
  controle,
  substantivo,
  rodape,
}: TabelaDadosProps<T>) {
  const semBusca = rodape !== undefined
  const navigate = useNavigate()
  const moldura = useMoldura()
  const { params, gravar: gravarNaUrl } = useEstadoNaUrl(chaveUrl)
  const [buscaLocal, setBuscaLocal] = useState('')
  // Só as listas com filtro ou ordem guardam o estado na URL; as abas das fichas não mexem nela.
  const comUrl = filtros !== undefined || ordenacoes !== undefined
  const busca = comUrl ? (params.get(nomeNaUrl(chaveUrl, 'q')) ?? '') : buscaLocal
  const setBusca = comUrl ? (valor: string) => gravarNaUrl({ q: valor }) : setBuscaLocal
  // O campo responde na hora; a lista só filtra 300 ms depois da última tecla (e a URL guarda o valor já filtrado).
  const [digitado, setDigitado] = useState(busca)
  useEffect(() => setDigitado(busca), [busca])
  useEffect(() => {
    if (digitado === busca) return
    const espera = setTimeout(() => setBusca(digitado), ESPERA_DA_BUSCA_MS)
    return () => clearTimeout(espera)
    // setBusca muda a cada render; só o texto digitado reinicia a espera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digitado])

  const listaDeFiltros = useMemo(() => filtros ?? [], [filtros])
  const valoresDaUrl = useMemo(
    () => valoresValidos(listaDeFiltros, (id) => params.get(nomeNaUrl(chaveUrl, id))),
    [listaDeFiltros, params, chaveUrl],
  )
  const valores = controle?.valores ?? valoresDaUrl
  const dadosFiltrados = useMemo(
    () =>
      dados === undefined || controle
        ? dados
        : aplicarFiltros(dados, listaDeFiltros, valores),
    [dados, listaDeFiltros, valores, controle],
  )
  const ordemAtual =
    ordenacoes?.find((o) => o.valor === params.get(nomeNaUrl(chaveUrl, 'ordem')))
      ?.valor ??
    ordenacoes?.[0]?.valor ??
    ''
  const ordenacaoAtiva = ordenacoes?.find((o) => o.valor === ordemAtual)
  const ordenacao = useMemo<SortingState>(
    () =>
      ordenacaoAtiva?.coluna
        ? [{ id: ordenacaoAtiva.coluna, desc: ordenacaoAtiva.decrescente ?? false }]
        : [],
    [ordenacaoAtiva],
  )
  const dadosOrdenados = useMemo(
    () =>
      ordenacaoAtiva?.comparar && dadosFiltrados
        ? [...dadosFiltrados].sort(ordenacaoAtiva.comparar)
        : dadosFiltrados,
    [dadosFiltrados, ordenacaoAtiva],
  )
  const filtrosAtivos = listaDeFiltros.filter((f) => valores[f.id])

  const tabela = useReactTable({
    data: dadosOrdenados ?? [],
    columns: colunas,
    state: { globalFilter: busca, sorting: ordenacao },
    onGlobalFilterChange: setBusca,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: porPagina } },
    autoResetPageIndex: !semBusca,
  })

  const linhas = tabela.getRowModel().rows
  // Na lista do servidor, "nada" com filtro ligado é filtro sem resultado, não lista vazia:
  // a barra precisa continuar na tela para a pessoa poder desfazer.
  const semRegistroNenhum =
    !carregando && (dados?.length ?? 0) === 0 && !(controle && filtrosAtivos.length > 0)
  const buscaSemResultado = !carregando && !semRegistroNenhum && linhas.length === 0
  const totalFiltrado = tabela.getFilteredRowModel().rows.length
  const totalDaLista = dados?.length ?? 0
  const temAlgoAtivo = busca !== '' || filtrosAtivos.length > 0
  const resultado =
    comUrl && !controle && temAlgoAtivo
      ? `Mostrando ${totalFiltrado} de ${totalDaLista}${
          substantivo
            ? ` ${plural(totalDaLista, substantivo.singular, substantivo.plural)}`
            : ''
        }`
      : null

  function limparFiltros() {
    if (controle) controle.aoLimpar()
    else
      gravarNaUrl({ q: '', ...Object.fromEntries(listaDeFiltros.map((f) => [f.id, ''])) })
  }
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
      'focus-visible:outline-offset-(--ring-inset) rounded-controle -mx-1 block max-w-full min-w-0 px-1 text-left max-lg:min-h-11 max-lg:content-center'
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

  const buscaNaBarra = comUrl && !ferramentas && !semBusca && !semRegistroNenhum
  const campoBusca = (
    <div
      className={cn(
        'relative w-full',
        comUrl ? 'sm:max-w-88 sm:min-w-48' : 'sm:max-w-sm',
      )}
    >
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2"
        aria-hidden
      />
      <Input
        type="search"
        value={digitado}
        onChange={(e) => setDigitado(e.target.value)}
        placeholder={placeholderBusca}
        className={cn(
          'text-corpo rounded-controle pl-10 max-lg:text-base',
          comUrl && 'h-10 max-lg:h-11',
        )}
        aria-label={rotuloBusca ?? placeholderBusca}
      />
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Com filtros: linha da busca, linha dos filtros e um filete antes da tabela (12 px entre as linhas, 16 px em volta do filete). */}
      <div
        data-faixa={comUrl ? '' : undefined}
        className={cn(
          comUrl ? 'border-border flex flex-col gap-4 border-b pb-4' : 'space-y-4',
          // O filete acompanha a sangria da tabela: o de cima e o do cabeçalho fecham nas mesmas bordas.
          comUrl && !moldura && SANGRIA_FILETE,
        )}
      >
        <div className={cn('flex flex-wrap items-center', comUrl ? 'gap-2' : 'gap-3')}>
          {!semBusca && !buscaNaBarra && campoBusca}

          {/* Retorno imediato do filtro: sem isto o usuário digita e não sabe se pegou algo. */}
          {!comUrl && busca && (
            <output className="text-meta text-muted-foreground">
              {totalFiltrado} de {dados?.length ?? 0}
            </output>
          )}

          {ferramentas && (
            <div
              className={cn(
                'flex flex-wrap items-center gap-2',
                // No celular as ações empilham numa coluna só, todas da mesma largura (antipadrão 27).
                'max-sm:grid max-sm:w-full max-sm:[&>*]:w-full',
                !semBusca && 'sm:ml-auto',
              )}
            >
              {ferramentas}
            </div>
          )}
        </div>

        {comUrl && !semRegistroNenhum && (
          <BarraDeFiltros
            dados={dados ?? []}
            filtros={listaDeFiltros}
            valores={valores}
            aoMudarFiltro={
              controle?.aoMudar ?? ((id, valor) => gravarNaUrl({ [id]: valor }))
            }
            semContagem={controle !== undefined}
            ordenacoes={ordenacoes ?? []}
            ordemAtual={ordemAtual}
            aoMudarOrdem={(valor) =>
              gravarNaUrl({ ordem: valor === ordenacoes?.[0]?.valor ? '' : valor })
            }
            aoLimpar={limparFiltros}
            temAlgoAtivo={temAlgoAtivo}
            busca={busca}
            aoLimparBusca={() => setBusca('')}
            resultado={resultado}
            totalResultados={controle?.total ?? totalFiltrado}
            inicio={buscaNaBarra ? campoBusca : undefined}
          />
        )}
      </div>

      {buscaSemResultado ? (
        <Aviso
          icone={SearchX}
          titulo={
            filtrosAtivos.length === 0
              ? `Nada encontrado para “${busca}”`
              : tituloSemResultado(substantivo)
          }
          texto={
            filtrosAtivos.length > 0
              ? `Filtros ativos: ${filtrosAtivos
                  .map(
                    (f) =>
                      `${f.rotulo}: ${f.opcoes.find((o) => o.valor === valores[f.id])?.rotulo ?? ''}`,
                  )
                  .join(', ')}.`
              : 'Confira a grafia ou busque por outra parte do nome.'
          }
          acao={
            <Button
              variant="secondary"
              onClick={filtrosAtivos.length > 0 ? limparFiltros : () => setBusca('')}
            >
              {filtrosAtivos.length > 0 ? 'Limpar filtros' : 'Limpar busca'}
            </Button>
          }
        />
      ) : (
        <div className={cn(moldura && [moldura, 'overflow-hidden'], !moldura && SANGRIA)}>
          {/* Os 12 px de sangria (SANGRIA) guardam o fundo da linha, o anel de foco do 1º link e o
              do botão de ação: nada é cortado pela rolagem e a tabela não rola para o lado. */}
          <div
            className={cn(
              'relative w-full md:overflow-x-auto',
              !moldura && 'md:-mb-(--ring-reach) md:pb-(--ring-reach)',
            )}
          >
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
                      const conteudo: ReactNode = header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())
                      return (
                        <th
                          role="columnheader"
                          key={header.id}
                          className={cn(
                            'text-meta text-muted-foreground h-11 px-3 text-left align-middle font-medium xl:px-4',
                            // O texto da 1ª coluna fica no mesmo x da busca, em toda tabela: a sangria devolve o recuo.
                            header.index === 0 &&
                              (moldura ? 'pl-0 xl:pl-0' : 'pl-3 xl:pl-3'),
                            header.column.columnDef.meta?.aPartirDe === 'xl' &&
                              'max-xl:hidden',
                          )}
                        >
                          {conteudo}
                        </th>
                      )
                    })}
                    {acoes && (
                      <th
                        role="columnheader"
                        className={cn('w-px', !moldura && 'md:pr-3')}
                      >
                        <span className="sr-only">Ações</span>
                      </th>
                    )}
                  </tr>
                ))}
              </thead>

              <tbody role="rowgroup" className="divide-border divide-y max-md:block">
                {carregando &&
                  LINHAS_ESQUELETO.map((chave) => (
                    <tr
                      role="row"
                      key={chave}
                      className={cn(
                        LINHA_CELULAR,
                        moldura ? 'max-md:px-4' : RECUO_DA_LINHA_CELULAR,
                      )}
                    >
                      {tabela.getVisibleLeafColumns().map((coluna) => (
                        <td
                          role="cell"
                          key={coluna.id}
                          className="px-3 py-3.5 max-md:p-0 xl:px-4"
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
                    const atual = linhaAtual?.(linha.original) ?? false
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
                        aria-current={atual ? 'true' : undefined}
                        className={cn(
                          'transition-colors',
                          atual ? FUNDO_DA_LINHA_ATUAL : escolherLinha && FUNDO_DA_LINHA,
                          escolherLinha &&
                            'cursor-pointer [-webkit-tap-highlight-color:transparent]',
                          escolherLinha && !atual && 'active:bg-muted',
                          LINHA_CELULAR,
                          moldura ? 'max-md:px-4' : RECUO_DA_LINHA_CELULAR,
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
                                'px-3 py-3 align-middle max-md:col-start-1 max-md:min-w-0 max-md:p-0 xl:px-4',
                                i === 0 &&
                                  (moldura ? 'md:pl-0 xl:pl-0' : 'md:pl-3 xl:pl-3'),
                                i === 0
                                  ? 'max-md:font-medium'
                                  : 'max-md:text-meta max-md:text-muted-foreground',
                                i > 0 && recuoCelular && 'max-md:pl-13',
                                celula.column.columnDef.meta?.celular === 'oculta' &&
                                  'max-md:hidden',
                                celula.column.columnDef.meta?.aPartirDe === 'xl' &&
                                  'max-xl:hidden',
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
                            className={cn(
                              'px-2 text-right whitespace-nowrap max-md:col-span-full max-md:p-0 max-md:text-left max-md:whitespace-normal md:w-px',
                              moldura ? 'md:pr-0' : 'md:pr-3',
                            )}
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

      {semBusca ? (
        rodape
      ) : (
        <Paginacao
          pagina={tabela.getState().pagination.pageIndex}
          totalPaginas={tabela.getPageCount()}
          resumo={`mostrando ${linhas.length} de ${totalFiltrado}`}
          aoAnterior={() => tabela.previousPage()}
          aoProxima={() => tabela.nextPage()}
        />
      )}
    </div>
  )
}
