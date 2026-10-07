import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-primary-subtle text-accent-foreground',
        neutro: 'bg-muted text-foreground font-medium',
        success: 'bg-success-subtle text-success-strong',
        warning: 'bg-warning-subtle text-warning-strong',
        destructive: 'bg-destructive-subtle text-destructive-strong',
        solid: 'text-white',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

type BadgeProps = Readonly<ComponentProps<'span'> & VariantProps<typeof badgeVariants>>

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
