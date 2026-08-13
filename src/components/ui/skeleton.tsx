import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Esqueleto de carregamento. O sistema anterior deixava a tela vazia até o
 * dado chegar — é a diferença mais perceptível da migração, e a mais barata.
 */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div aria-hidden className={cn('bg-muted pulsa rounded-lg', className)} {...props} />
  )
}
