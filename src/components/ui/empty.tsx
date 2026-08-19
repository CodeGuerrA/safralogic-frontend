import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Empty({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'border-border bg-card grid place-items-center rounded-xl border border-dashed',
        className,
      )}
      {...props}
    />
  )
}

export function EmptyContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('mx-auto max-w-sm px-6 py-6 text-center', className)} {...props} />
  )
}

export function EmptyMedia({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground mx-auto grid size-12 place-items-center rounded-xl',
        className,
      )}
      {...props}
    />
  )
}

export function EmptyTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('mt-4 font-semibold', className)} {...props} />
}

export function EmptyDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-muted-foreground mt-1.5 text-sm', className)} {...props} />
}
