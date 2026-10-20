import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export interface ItemBreadcrumb {
  rotulo: string
  /** Ausente = página atual (não é link, ganha `aria-current`). */
  para?: string
}

/**
 * Trilha de navegação. Ideia trazida do catálogo 21st.dev ("Page Header with
 * Breadcrumbs") para dar mais contexto de onde a tela de detalhe está do que
 * o link solto "← Voltar" que havia antes.
 */
export function Breadcrumb({ itens }: { readonly itens: ItemBreadcrumb[] }) {
  return (
    <nav aria-label="Trilha" className="text-meta text-muted-foreground flex flex-wrap items-center">
      {itens.map((item, i) => (
        <span key={item.rotulo} className="flex items-center">
          {i > 0 && <ChevronRight className="mx-1.5 size-3.5 shrink-0" aria-hidden />}
          {item.para ? (
            <Link
              to={item.para}
              className="hover:text-foreground transition-colors max-lg:inline-flex max-lg:min-h-11 max-lg:items-center"
            >
              {item.rotulo}
            </Link>
          ) : (
            <span aria-current="page" className="text-foreground font-medium">
              {item.rotulo}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}
