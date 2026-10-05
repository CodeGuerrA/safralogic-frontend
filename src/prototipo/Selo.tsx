import { cn } from '@/lib/utils'
import type { EstadoOperacao } from './dados'

const ESTILO: Record<EstadoOperacao, { fundo: string; texto: string; ponto: string }> = {
  concluida: {
    fundo: 'bg-success-subtle',
    texto: 'text-success-strong',
    ponto: 'bg-success',
  },
  hoje: { fundo: 'bg-warning-subtle', texto: 'text-warning-strong', ponto: 'bg-warning' },
  atrasada: {
    fundo: 'bg-destructive-subtle',
    texto: 'text-destructive-strong',
    ponto: 'bg-destructive',
  },
  pendente: { fundo: 'bg-muted', texto: 'text-muted-foreground', ponto: 'bg-input' },
}

/** Estado sempre com texto; a cor só reforça. */
export function Selo({
  estado,
  children,
}: {
  readonly estado: EstadoOperacao
  readonly children: string
}) {
  const e = ESTILO[estado]
  return (
    <span
      className={cn(
        'text-meta rounded-selo inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 font-medium',
        e.fundo,
        e.texto,
      )}
    >
      <span className={cn('size-1.5 rounded-full', e.ponto)} aria-hidden />
      {children}
    </span>
  )
}
