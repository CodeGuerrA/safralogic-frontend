import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

type TextareaProps = Readonly<ComponentProps<'textarea'> & { invalid?: boolean }>

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(
        'bg-card placeholder:text-muted-foreground min-h-24 w-full rounded-controle border px-3 py-2 text-sm transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-60',
        invalid
          ? 'border-destructive'
          : 'border-input focus-visible:border-primary',
        className,
      )}
      {...props}
    />
  )
}
