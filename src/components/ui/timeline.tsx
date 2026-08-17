import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Timeline({ className, ...props }: ComponentProps<'ol'>) {
  return <ol className={cn('border-border ml-1.5 space-y-4 border-l', className)} {...props} />
}

export function TimelineItem({ className, ...props }: ComponentProps<'li'>) {
  return <li className={cn('relative pl-5', className)} {...props} />
}

export function TimelineDot({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'bg-primary ring-card absolute top-1 left-[-5px] size-2.5 rounded-full ring-4',
        className,
      )}
      aria-hidden
      {...props}
    />
  )
}

export function TimelineTitle({ className, ...props }: ComponentProps<'span'>) {
  return <span className={cn('text-sm font-medium', className)} {...props} />
}

export function TimelineMeta({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span className={cn('text-muted-foreground text-xs tabular-nums', className)} {...props} />
  )
}
