import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { Empty, EmptyContent, EmptyDescription, EmptyTitle } from '@/components/ui/empty'
import { cn } from '@/lib/utils'

interface AvisoDoLaudoProps {
  readonly titulo: string
  readonly descricao: string
  /** Para onde o botão leva (a ficha do talhão). */
  readonly voltarPara: string
}

/** Tela de espera ou de ausência do laudo, com a saída de volta ao talhão. */
export function AvisoDoLaudo({ titulo, descricao, voltarPara }: AvisoDoLaudoProps) {
  return (
    <Empty className="min-h-[40vh]">
      <EmptyContent>
        <EmptyTitle className="mt-0 text-lg">{titulo}</EmptyTitle>
        <EmptyDescription>{descricao}</EmptyDescription>
        <Link to={voltarPara} className={cn(buttonVariants(), 'mt-5')}>
          Voltar ao talhão
        </Link>
      </EmptyContent>
    </Empty>
  )
}
