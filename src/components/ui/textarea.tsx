import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface TextareaProps extends Readonly<ComponentProps<'textarea'>> {
  readonly invalid?: boolean
}

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(
        'bg-card placeholder:text-muted-foreground min-h-24 w-full rounded-lg border px-3 py-2 text-sm transition-colors',
        'focus-visible:ring-4 focus-visible:outline-none',
        'disabled:cursor-not-allowed disabled:opacity-60',
        invalid
          ? 'border-destructive focus-visible:ring-destructive/20'
          : 'border-input focus-visible:border-primary focus-visible:ring-primary/20',
        className,
      )}
      {...props}
    />
  )
}
