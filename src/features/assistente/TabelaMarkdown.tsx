import { useContext, useMemo, type ComponentProps } from 'react'
import type { Element, ElementContent } from 'hast'
import { cn } from '@/lib/utils'
import { colunasNumericas } from './numerosDaTabela'
import { TabelaContexto, type ContextoDaTabela } from './tabelaContexto'

/** A partir de quantas colunas a tabela vira blocos quando a caixa é estreita (até 3 cabem como tabela). */
const COLUNAS_PARA_EMPILHAR = 4

function textoDoHast(no: ElementContent): string {
  if (no.type === 'text') return no.value
  return no.type === 'element' ? no.children.map(textoDoHast).join('') : ''
}

function filhosDeElemento(no: Element, tag: string): Element[] {
  return no.children.filter((c): c is Element => c.type === 'element' && c.tagName === tag)
}

/** Lê a tabela do `react-markdown` (nó hast): o cabeçalho, o texto de cada célula do corpo e a coluna de cada célula. */
function lerTabela(tabela: Element): ContextoDaTabela {
  const colunaDaCelula = new WeakMap<Element, number>()
  const corpo: string[][] = []
  let rotulos: string[] = []
  for (const secao of [...filhosDeElemento(tabela, 'thead'), ...filhosDeElemento(tabela, 'tbody')]) {
    const ehCorpo = secao.tagName === 'tbody'
    for (const linha of filhosDeElemento(secao, 'tr')) {
      const celulas = linha.children.filter(
        (c): c is Element => c.type === 'element' && (c.tagName === 'td' || c.tagName === 'th'),
      )
      celulas.forEach((celula, coluna) => colunaDaCelula.set(celula, coluna))
      if (ehCorpo) corpo.push(celulas.map(textoDoHast))
      else rotulos = celulas.map((c) => textoDoHast(c).trim())
    }
  }
  return {
    colunasNumericas: colunasNumericas(corpo),
    colunaDaCelula,
    rotulos,
    empilhar: rotulos.length >= COLUNAS_PARA_EMPILHAR,
  }
}

type PropsDeTabela = ComponentProps<'table'> & { node?: Element }
type PropsDeLinha = ComponentProps<'tr'> & { node?: Element }
type PropsDeCelula = ComponentProps<'td'> & { node?: Element }

/*
 * Caixa estreita (o painel do chat tem ~410 px de conteúdo no computador e ~320 px no celular): tabela com 4 colunas
 * ou mais vira um bloco por linha, a 1ª coluna como título e as outras como "rótulo: valor", um dado por linha.
 * Os papéis (table, row, cell) ficam explícitos para o leitor de tela continuar lendo como tabela mesmo com
 * `display: block`. Caixa larga: tabela normal, com o cabeçalho preso no topo.
 */
const EMPILHADA = {
  tabela:
    '@max-lg/tabela:block @max-lg/tabela:[&_tbody]:block @max-lg/tabela:[&_thead]:sr-only',
  linha: '@max-lg/tabela:block @max-lg/tabela:border-border @max-lg/tabela:border-b @max-lg/tabela:py-2 @max-lg/tabela:last:border-b-0',
  titulo: '@max-lg/tabela:block @max-lg/tabela:border-0 @max-lg/tabela:py-1 @max-lg/tabela:font-semibold',
  par: '@max-lg/tabela:flex @max-lg/tabela:min-w-0 @max-lg/tabela:justify-between @max-lg/tabela:gap-4 @max-lg/tabela:border-0 @max-lg/tabela:py-1 @max-lg/tabela:before:text-muted-foreground @max-lg/tabela:before:content-[attr(data-rotulo)]',
}

/** `tabular-nums` mantém os algarismos do mesmo tamanho, para as casas decimais alinharem. */
export function TabelaMarkdown({ node, children, ...props }: PropsDeTabela) {
  const contexto = useMemo(() => (node ? lerTabela(node) : null), [node])
  return (
    <div className="@container/tabela my-3 first:mt-0 last:mb-0">
      <div
        role="region"
        aria-label="Tabela"
        tabIndex={0}
        className="border-border max-h-96 overflow-auto rounded-lg border"
      >
        <TabelaContexto.Provider value={contexto}>
          <table
            {...props}
            role="table"
            className={cn(
              'w-full border-separate border-spacing-0 text-sm tabular-nums',
              contexto?.empilhar && EMPILHADA.tabela,
            )}
          >
            {children}
          </table>
        </TabelaContexto.Provider>
      </div>
    </div>
  )
}

export function LinhaDaTabela({ node: _node, className, ...props }: PropsDeLinha) {
  const contexto = useContext(TabelaContexto)
  return (
    <tr
      {...props}
      role="row"
      className={cn('[&:last-child>td]:border-b-0', contexto?.empilhar && EMPILHADA.linha, className)}
    />
  )
}

function useColuna(node: Element | undefined): number | undefined {
  const contexto = useContext(TabelaContexto)
  return node ? contexto?.colunaDaCelula.get(node) : undefined
}

/** Alinhamento da coluna inteira: à direita só se todas as células com dado dela são número. */
function useAlinhamento(node: Element | undefined): 'left' | 'right' {
  const contexto = useContext(TabelaContexto)
  const coluna = useColuna(node)
  return coluna !== undefined && contexto?.colunasNumericas[coluna] === true ? 'right' : 'left'
}

export function CabecalhoDaTabela({ node, children, className, style, ...props }: PropsDeCelula) {
  return (
    <th
      {...props}
      role="columnheader"
      style={{ ...style, textAlign: useAlinhamento(node) }}
      className={cn('bg-muted border-border sticky top-0 border-b px-3 py-2 font-semibold whitespace-nowrap', className)}
    >
      {children}
    </th>
  )
}

export function CelulaDaTabela({ node, children, className, style, ...props }: PropsDeCelula) {
  const contexto = useContext(TabelaContexto)
  const coluna = useColuna(node)
  const alinhamento = useAlinhamento(node)
  const empilhar = contexto?.empilhar === true
  return (
    <td
      {...props}
      role="cell"
      data-rotulo={empilhar && coluna !== undefined && coluna > 0 ? contexto.rotulos[coluna] : undefined}
      style={{ ...style, textAlign: alinhamento }}
      // Texto quebra linha com largura mínima (nunca uma palavra por linha); número fica numa linha só.
      className={cn(
        'border-border border-b px-3 py-2 align-top',
        alinhamento === 'right' ? 'whitespace-nowrap' : 'min-w-32',
        empilhar && (coluna === 0 ? EMPILHADA.titulo : EMPILHADA.par),
        className,
      )}
    >
      {children}
    </td>
  )
}
