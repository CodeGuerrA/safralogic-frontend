import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export interface ItemListaFicha {
  readonly chave: string | number
  readonly href: string
  readonly titulo: string
  readonly detalhe?: ReactNode
  /** À direita, antes da seta: um número ou um selo. */
  readonly lateral?: ReactNode
}

/** Itens ligados à ficha (as fazendas do produtor, os talhões da fazenda), cada um um link. */
export function ListaFicha({ itens }: { readonly itens: readonly ItemListaFicha[] }) {
  return (
    <ul className="bg-card border-border rounded-cartao divide-border divide-y overflow-hidden border">
      {itens.map((item) => (
        <li key={item.chave}>
          <Link
            to={item.href}
            className="hover:bg-muted/50 focus-visible:bg-muted/50 flex items-center gap-3 px-4 py-3 transition-colors focus-visible:outline-none"
          >
            <span className="min-w-0 flex-1">
              <span className="text-corpo block truncate font-medium">{item.titulo}</span>
              {item.detalhe && (
                <span className="text-meta text-muted-foreground block truncate">
                  {item.detalhe}
                </span>
              )}
            </span>
            {item.lateral && (
              <span className="text-meta text-muted-foreground shrink-0 tabular-nums">
                {item.lateral}
              </span>
            )}
            <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}
