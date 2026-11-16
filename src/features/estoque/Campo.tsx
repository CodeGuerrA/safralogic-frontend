import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'

/** Rótulo, campo e erro de um campo do estoque; o placeholder nunca faz o papel do rótulo. */
export function Campo({
  id,
  rotulo,
  opcional = false,
  erro,
  dica,
  children,
}: {
  readonly id: string
  readonly rotulo: string
  readonly opcional?: boolean
  readonly erro?: string
  /** Uma regra que muda o que a pessoa digita, junto do campo. */
  readonly dica?: string
  readonly children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {rotulo}
        {opcional && <span className="text-muted-foreground font-normal"> (opcional)</span>}
      </Label>
      {children}
      {dica && !erro && (
        <p id={`dica-${id}`} className="text-meta text-muted-foreground">
          {dica}
        </p>
      )}
      {erro && (
        <p id={`erro-${id}`} role="alert" className="text-meta text-destructive-strong font-medium">
          {erro}
        </p>
      )}
    </div>
  )
}
