import type { ReactNode } from 'react'
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { Breadcrumb, type ItemBreadcrumb } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface CabecalhoDetalheProps {
  readonly itensBreadcrumb: ItemBreadcrumb[]
  readonly nome: string
  readonly subtitulo?: ReactNode
  readonly carregando?: boolean
  readonly aoEditar: () => void
  /** A ação principal da ficha (verde); no celular vem primeiro, na largura toda. */
  readonly acaoPrincipal?: ReactNode
  readonly aoExcluir: () => void
  /** "Excluir produtor": a ação destrutiva fica no menu, longe do clique por engano. */
  readonly rotuloExcluir: string
  /**
   * "Editar talhão": com ele, Editar sai do topo e vira o primeiro item de "Mais
   * ações" (ficha em abas, em que cada aba já tem a sua ação).
   */
  readonly rotuloEditarNoMenu?: string
}

/**
 * Cabeçalho das fichas (produtor, fazenda, talhão), como a ficha do protótipo:
 * trilha, título, uma linha de apoio e as ações. Uma só ação verde; Editar é
 * neutro e Excluir mora em "Mais ações".
 */
export function CabecalhoDetalhe({
  itensBreadcrumb,
  nome,
  subtitulo,
  carregando = false,
  aoEditar,
  acaoPrincipal,
  aoExcluir,
  rotuloExcluir,
  rotuloEditarNoMenu,
}: CabecalhoDetalheProps) {
  return (
    <div className="space-y-4">
      <Breadcrumb itens={itensBreadcrumb} />

      {carregando ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
      ) : (
        // Só o menu ••• de ação (ficha em abas): ele fica na linha do título também no celular.
        <header
          className={cn(
            'flex gap-4',
            acaoPrincipal || !rotuloEditarNoMenu
              ? 'flex-col lg:flex-row lg:items-end lg:justify-between'
              : 'flex-row items-start justify-between',
          )}
        >
          <div className="min-w-0 space-y-1.5">
            <h1 className="text-titulo font-semibold text-balance">{nome}</h1>
            {subtitulo && (
              <div className="text-corpo text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                {subtitulo}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {!rotuloEditarNoMenu && (
              <Button
                variant="secondary"
                size="lg"
                onClick={aoEditar}
                className="flex-1 sm:flex-none"
              >
                <Pencil aria-hidden />
                Editar
              </Button>
            )}
            {acaoPrincipal && (
              <div className="order-first w-full *:w-full sm:order-none sm:w-auto sm:*:w-auto">
                {acaoPrincipal}
              </div>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={`Mais ações de ${nome}`}
                className="hover:bg-muted border-border focus-visible:ring-ring rounded-botao grid size-12 shrink-0 place-items-center border transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <Ellipsis className="size-5" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {rotuloEditarNoMenu && (
                  <DropdownMenuItem onSelect={aoEditar}>
                    <Pencil aria-hidden />
                    {rotuloEditarNoMenu}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onSelect={aoExcluir}
                  className="text-destructive-strong focus:bg-destructive-subtle data-[highlighted]:bg-destructive-subtle"
                >
                  <Trash2 className="text-destructive-strong!" aria-hidden />
                  {rotuloExcluir}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      )}
    </div>
  )
}
