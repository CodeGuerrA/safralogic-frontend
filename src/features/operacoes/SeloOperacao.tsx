import type { TipoOperacao } from '@/api/tipos'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from './aparencia'

/**
 * Tipo da operação como o guia de identidade pede: ponto na cor da categoria e
 * texto escuro, com o ícone como segunda pista (cor nunca sozinha). Texto branco
 * sobre a cor da categoria reprovava no AA (3,2:1 na colheita).
 */
export function SeloOperacao({
  tipo,
  className,
}: {
  readonly tipo: TipoOperacao
  readonly className?: string
}) {
  const { rotulo, classeFundo, icone: Icone } = APARENCIA_OPERACAO[tipo]
  return (
    <span className={cn('inline-flex items-center gap-2 font-medium', className)}>
      <span className={cn('size-2.5 shrink-0 rounded-full', classeFundo)} aria-hidden />
      <Icone className="text-muted-foreground size-4 shrink-0" aria-hidden />
      {rotulo}
    </span>
  )
}
