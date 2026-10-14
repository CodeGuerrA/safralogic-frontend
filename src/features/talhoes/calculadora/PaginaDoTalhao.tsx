import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, SearchX } from 'lucide-react'
import type { Fazenda, Talhao } from '@/api/tipos'
import { Breadcrumb, type ItemBreadcrumb } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Aviso } from '@/components/Aviso'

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
    <header className="space-y-4">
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-titulo font-semibold text-balance">{titulo}</h1>
          {talhao ? (
            <p className="text-corpo text-muted-foreground mt-1">{descricao}</p>
          ) : (
            <Skeleton className="mt-2 h-4 w-72" />
          )}
        </div>
        {acao && <div className="shrink-0 *:w-full sm:*:w-auto">{acao}</div>}
      </div>
    </header>
  )
}

export function TalhaoNaoEncontrado() {
  const navigate = useNavigate()
  return (
    <Aviso
      icone={SearchX}
      titulo="Talhão não encontrado"
      texto="Ele pode ter sido excluído, ou o endereço está errado."
      acao={
        <Button variant="secondary" onClick={() => navigate('/talhoes')}>
          <ArrowLeft aria-hidden />
          Voltar para talhões
        </Button>
      }
    />
  )
}
