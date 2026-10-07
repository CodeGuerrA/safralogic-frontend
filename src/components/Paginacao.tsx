import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PaginacaoProps {
  /** Página atual, a partir de 0. */
  readonly pagina: number
  readonly totalPaginas: number
  /** Complemento do "Página X de Y" (ex.: "mostrando 10 de 42"). */
  readonly resumo?: string
  readonly aoAnterior: () => void
  readonly aoProxima: () => void
}

/** Rodapé de paginação do app (tabelas e listas): some com uma página só. */
export function Paginacao({
  pagina,
  totalPaginas,
  resumo,
  aoAnterior,
  aoProxima,
}: PaginacaoProps) {
  if (totalPaginas <= 1) return null
  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-meta text-muted-foreground">
        Página {pagina + 1} de {totalPaginas}
        {resumo ? `, ${resumo}` : null}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={aoAnterior} disabled={pagina <= 0}>
          <ChevronLeft aria-hidden />
          Anterior
        </Button>
        <Button
          variant="secondary"
          onClick={aoProxima}
          disabled={pagina >= totalPaginas - 1}
        >
          Próxima
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  )
}
