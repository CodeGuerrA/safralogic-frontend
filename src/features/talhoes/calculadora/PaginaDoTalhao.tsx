import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import type { Fazenda, Talhao } from '@/api/tipos'
import { Breadcrumb, type ItemBreadcrumb } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Empty, EmptyContent, EmptyDescription, EmptyTitle } from '@/components/ui/empty'

interface CabecalhoDoTalhaoProps {
  readonly talhaoId: number
  readonly talhao: Talhao | undefined
  readonly fazenda: Fazenda | undefined
  /** Itens da trilha depois do talhão ("Calculadora", "Histórico"). */
  readonly trilha: readonly ItemBreadcrumb[]
  readonly titulo: string
  readonly descricao: ReactNode
  readonly acao?: ReactNode
}

/**
 * Cabeçalho das páginas que vivem dentro de um talhão (calculadora e histórico):
 * trilha Fazenda › Talhão › …, título e a ação da página na mesma linha.
 */
export function CabecalhoDoTalhao({
  talhaoId,
  talhao,
  fazenda,
  trilha,
  titulo,
  descricao,
  acao,
}: CabecalhoDoTalhaoProps) {
  return (
    <header className="space-y-3">
      <Breadcrumb
        itens={[
          {
            rotulo: fazenda?.name ?? 'Talhões',
            para: fazenda ? `/fazendas/${fazenda.id}` : '/talhoes',
          },
          { rotulo: talhao?.name ?? 'Talhão', para: `/talhoes/${talhaoId}` },
          ...trilha,
        ]}
      />
      <div className="border-border flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <h1 className="text-titulo font-semibold text-balance">{titulo}</h1>
          {talhao ? (
            <p className="text-muted-foreground mt-1 text-sm">{descricao}</p>
          ) : (
            <Skeleton className="mt-2 h-4 w-72" />
          )}
        </div>
        {acao}
      </div>
    </header>
  )
}

export function TalhaoNaoEncontrado() {
  const navigate = useNavigate()
  return (
    <Empty className="min-h-[45vh]">
      <EmptyContent>
        <EmptyTitle className="mt-0 text-lg">Talhão não encontrado</EmptyTitle>
        <EmptyDescription>
          Ele pode ter sido removido ou o link está incorreto.
        </EmptyDescription>
        <Button onClick={() => navigate('/talhoes')} className="mt-5">
          <ArrowLeft aria-hidden />
          Voltar para talhões
        </Button>
      </EmptyContent>
    </Empty>
  )
}
