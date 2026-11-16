import type { TipoOperacao } from '@/api/tipos'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from './aparencia'

/**
 * Tipo da operação: ícone da categoria e o nome escrito (cor nunca sozinha). A bolinha
 * colorida antes do ícone saiu (Carlos, 16/11/2026): era um ponto sem significado ao
 * lado de um ícone que já diz o tipo. A cor da categoria continua no calendário e na
 * linha da safra.
 */
export function SeloOperacao({
  tipo,
  className,
}: {
  readonly tipo: TipoOperacao
  readonly className?: string
}) {
  const { rotulo, icone: Icone } = APARENCIA_OPERACAO[tipo]
  return (
    <span className={cn('inline-flex items-center gap-2 font-medium', className)}>
      <Icone className="text-muted-foreground size-5 shrink-0" aria-hidden />
      {rotulo}
    </span>
  )
}
