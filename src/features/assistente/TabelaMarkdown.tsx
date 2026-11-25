import { useContext, useMemo, type ComponentProps, type ReactNode } from 'react'
import type { Element, ElementContent } from 'hast'
import { cn } from '@/lib/utils'
import { colunasNumericas, ehNumeroPtBr } from './numerosDaTabela'
import { TabelaContexto, type ContextoDaTabela } from './tabelaContexto'
import { textoDoNo } from './textoDoNo'

function textoDoHast(no: ElementContent): string {
  if (no.type === 'text') return no.value
  return no.type === 'element' ? no.children.map(textoDoHast).join('') : ''
}

function filhosDeElemento(no: Element, tag: string): Element[] {
  return no.children.filter((c): c is Element => c.type === 'element' && c.tagName === tag)
}

/** Lê a tabela do `react-markdown` (nó hast): o texto de cada célula do corpo e a coluna de cada célula. */
function lerTabela(tabela: Element): ContextoDaTabela {
  const colunaDaCelula = new WeakMap<Element, number>()
  const corpo: string[][] = []
  for (const secao of [...filhosDeElemento(tabela, 'thead'), ...filhosDeElemento(tabela, 'tbody')]) {
    const ehCorpo = secao.tagName === 'tbody'
    for (const linha of filhosDeElemento(secao, 'tr')) {
      const celulas = linha.children.filter(
        (c): c is Element => c.type === 'element' && (c.tagName === 'td' || c.tagName === 'th'),
      )
      celulas.forEach((celula, coluna) => colunaDaCelula.set(celula, coluna))
      if (ehCorpo) corpo.push(celulas.map(textoDoHast))
    }
  }
  return { colunasNumericas: colunasNumericas(corpo), colunaDaCelula }
}

type PropsDeTabela = ComponentProps<'table'> & { node?: Element }
type PropsDeCelula = ComponentProps<'td'> & { node?: Element }

/**
 * Caixa rolável (na horizontal e, se alta, na vertical) com o cabeçalho preso no topo.
 * `tabular-nums` mantém os algarismos do mesmo tamanho, para as casas decimais alinharem.
 */
export function TabelaMarkdown({ node, children, ...props }: PropsDeTabela) {
  const contexto = useMemo(() => (node ? lerTabela(node) : null), [node])
  return (
    <div
      role="region"
      aria-label="Tabela"
      tabIndex={0}
      className="border-border my-3 max-h-96 overflow-auto rounded-lg border first:mt-0 last:mb-0"
    >
      <TabelaContexto.Provider value={contexto}>
        <table {...props} className="w-full min-w-max border-separate border-spacing-0 text-sm tabular-nums">
          {children}
        </table>
      </TabelaContexto.Provider>
    </div>
  )
}

/** Alinha à direita quando a coluna é numérica ou o conteúdo da célula é um número pt-BR. */
function useAlinhamentoNumerico(node: Element | undefined, children: ReactNode, cabecalho: boolean) {
  const contexto = useContext(TabelaContexto)
  const coluna = node ? contexto?.colunaDaCelula.get(node) : undefined
  const daColuna = coluna !== undefined && contexto?.colunasNumericas[coluna] === true
  return daColuna || (!cabecalho && ehNumeroPtBr(textoDoNo(children)))
}

export function CabecalhoDaTabela({ node, children, className, ...props }: PropsDeCelula) {
  const direita = useAlinhamentoNumerico(node, children, true)
  return (
    <th
      {...props}
      className={cn(
        'bg-muted border-border sticky top-0 border-b px-3 py-2 font-semibold whitespace-nowrap',
        direita ? 'text-right' : 'text-left',
        className,
      )}
    >
      {children}
    </th>
  )
}

export function CelulaDaTabela({ node, children, className, ...props }: PropsDeCelula) {
  const direita = useAlinhamentoNumerico(node, children, false)
  return (
    <td
      {...props}
      className={cn(
        'border-border border-b px-3 py-2 align-top',
        direita && 'text-right whitespace-nowrap',
        className,
      )}
    >
      {children}
    </td>
  )
}
