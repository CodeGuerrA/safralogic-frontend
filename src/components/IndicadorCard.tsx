import { motion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface IndicadorCardProps {
  readonly rotulo: string
  readonly valor: number | undefined
  /** Complemento discreto: "3 sem talhão", "1.088 ha no total". */
  readonly detalhe?: string
  readonly icone: LucideIcon
  readonly carregando?: boolean
  /** Chama atenção quando o número exige ação (ex.: operações atrasadas). */
  readonly destaque?: boolean
  readonly indice?: number
}

export function IndicadorCard({
  rotulo,
  valor,
  detalhe,
  icone: Icone,
  carregando = false,
  destaque = false,
  indice = 0,
}: IndicadorCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: indice * 0.05, type: 'spring', stiffness: 260, damping: 28 }}
      className={cn(
        'group border-border bg-card relative overflow-hidden rounded-xl border p-5 shadow-sm transition-shadow hover:shadow-md',
        destaque && 'border-warning/40',
      )}
    >
      {/* Faixa de cor no topo, que ganha presença no hover */}
      <span
        aria-hidden
        className={cn(
          'absolute inset-x-0 top-0 h-1 opacity-60 transition-opacity group-hover:opacity-100',
          destaque ? 'bg-warning' : 'bg-primary',
        )}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted-foreground truncate text-sm">{rotulo}</p>

          {carregando ? (
            <Skeleton className="mt-2 h-8 w-14" />
          ) : (
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
              {valor ?? 0}
            </p>
          )}

          {carregando ? (
            <Skeleton className="mt-2 h-3 w-24" />
          ) : (
            detalhe && (
              <p className="text-muted-foreground mt-1 truncate text-xs">{detalhe}</p>
            )
          )}
        </div>

        <span
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-105',
            destaque
              ? 'bg-warning-subtle text-warning-strong'
              : 'bg-primary-subtle text-primary',
          )}
        >
          <Icone className="size-5" aria-hidden />
        </span>
      </div>
    </motion.div>
  )
}
