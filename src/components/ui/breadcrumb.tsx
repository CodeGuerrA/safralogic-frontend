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
        <span key={item.rotulo} className="flex min-w-0 items-center">
          {i > 0 && <ChevronRight className="mx-1.5 size-3.5 shrink-0" aria-hidden />}
          {item.para ? (
            <Link
              to={item.para}
              title={item.rotulo}
              className="hover-fino:hover:text-foreground flex min-w-0 max-w-56 items-center transition-colors max-lg:min-h-11 md:max-w-sm"
            >
              <span className="truncate">{item.rotulo}</span>
            </Link>
          ) : (
            <span
              aria-current="page"
              title={item.rotulo}
              className="text-foreground max-w-56 truncate font-medium md:max-w-sm"
            >
              {item.rotulo}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}
