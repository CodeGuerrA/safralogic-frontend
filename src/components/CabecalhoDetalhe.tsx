import { Breadcrumb, type ItemBreadcrumb } from '@/components/ui/breadcrumb'
import { Skeleton } from '@/components/ui/skeleton'

interface CabecalhoDetalheProps {
  readonly itensBreadcrumb: ItemBreadcrumb[]
  readonly nome: string
  readonly carregando?: boolean
}

/**
 * Cabeçalho das fichas (produtor, fazenda, talhão): só a trilha e o título, que é o
 * que pode ficar sobre o fundo da página. Nada embaixo do título e nenhum botão solto:
 * Editar e Excluir moram no alto da primeira caixa da ficha (AcoesDaFicha).
 */
export function CabecalhoDetalhe({
  itensBreadcrumb,
  nome,
  carregando = false,
}: CabecalhoDetalheProps) {
  return (
    <div className="space-y-4">
      <Breadcrumb itens={itensBreadcrumb} />

      {carregando ? (
        <Skeleton className="h-(--text-titulo--line-height) w-64 max-w-full" />
      ) : (
        <h1 className="text-titulo font-semibold text-balance">{nome}</h1>
      )}
    </div>
  )
}
