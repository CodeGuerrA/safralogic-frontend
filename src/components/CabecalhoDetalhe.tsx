import type { ReactNode } from 'react'
import { Breadcrumb, type ItemBreadcrumb } from '@/components/ui/breadcrumb'
import { Avatar } from '@/components/Avatar'
import { Skeleton } from '@/components/ui/skeleton'

interface CabecalhoDetalheProps {
  readonly itensBreadcrumb: ItemBreadcrumb[]
  readonly nome: string
  readonly subtitulo?: ReactNode
  readonly acoes: ReactNode
  readonly carregando?: boolean
}

/**
 * Cabeçalho das telas de detalhe (produtor, fazenda, e depois talhão):
 * trilha + identidade (avatar, nome, subtítulo) + ações, como chrome da
 * página — não mais dentro do mesmo card branco que os dados secundários.
 * Layout adaptado do "Page Header with Breadcrumbs" (catálogo 21st.dev):
 * título e ações na mesma linha, separados por uma régua embaixo.
 */
export function CabecalhoDetalhe({
  itensBreadcrumb,
  nome,
  subtitulo,
  acoes,
  carregando = false,
}: CabecalhoDetalheProps) {
  return (
    <div className="space-y-3">
      <Breadcrumb itens={itensBreadcrumb} />

      {carregando ? (
        <div className="border-border flex items-center gap-4 border-b pb-5">
          <Skeleton className="size-14 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
      ) : (
        <div className="border-border flex flex-wrap items-end justify-between gap-4 border-b pb-5">
          <div className="flex items-center gap-4">
            <Avatar nome={nome} className="size-14 text-base" />
            <div>
              <h1 className="text-titulo font-semibold text-balance">{nome}</h1>
              {subtitulo && (
                <div className="text-muted-foreground mt-0.5 text-sm">{subtitulo}</div>
              )}
            </div>
          </div>

          <div className="flex gap-2">{acoes}</div>
        </div>
      )}
    </div>
  )
}
