import * as Primitiva from '@radix-ui/react-switch'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Switch({ className, ...props }: ComponentProps<typeof Primitiva.Root>) {
  return (
    <Primitiva.Root
      className={cn(
        'bg-input data-[state=checked]:bg-primary focus-visible:ring-primary/20 relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-4 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 max-lg:box-content max-lg:bg-clip-content max-lg:py-2.5',
        className,
      )}
      {...props}
    >
      <Primitiva.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </Primitiva.Root>
  )
}
