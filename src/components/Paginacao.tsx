import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PaginacaoProps {
  /** Página atual, a partir de 0. */
  readonly pagina: number
  readonly totalPaginas: number
  /** Complemento do "Página X de Y" (ex.: "10 de 42 registros"). */
  readonly resumo?: ReactNode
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
    <div className="flex items-center justify-between gap-4">
      <p className="text-muted-foreground text-sm">
        Página <strong>{pagina + 1}</strong> de <strong>{totalPaginas}</strong>
        {resumo ? <> · {resumo}</> : null}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={aoAnterior} disabled={pagina <= 0}>
          <ChevronLeft aria-hidden />
          Anterior
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={aoProxima}
          disabled={pagina >= totalPaginas - 1}
        >
          Próxima
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </div>
  )
}
