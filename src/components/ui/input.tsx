import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

type InputProps = Readonly<ComponentProps<'input'> & { invalid?: boolean }>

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
        'bg-card placeholder:text-muted-foreground h-11 w-full rounded-controle border px-3 text-sm transition-colors',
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
