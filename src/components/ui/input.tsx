import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface InputProps extends Readonly<ComponentProps<'input'>> {
  readonly invalid?: boolean
}

/*
 * O estado inválido é uma classe condicional em vez da variante `aria-invalid:`
 * do Tailwind: as duas funcionam, mas a condicional deixa explícito no código
 * qual é o par de estilos de cada estado, em vez de depender de o leitor saber
 * o que a variante sobrescreve.
 */
export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        'bg-card placeholder:text-muted-foreground h-11 w-full rounded-lg border px-3 text-sm transition-colors',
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
