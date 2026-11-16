import * as Primitiva from '@radix-ui/react-tooltip'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Dica do shadcn (new-york-v4) sobre @radix-ui/react-tooltip. Abre no foco do teclado
 * sem atraso (Tab). Hoje só o protótipo aprovado usa; o menu do sistema mostra o
 * nome de cada item e não precisa de dica. A dica é só o
 * nome à vista: o nome acessível continua no próprio elemento (aria-label).
 */
export const TooltipProvider = ({
  delayDuration = 0,
  ...props
}: ComponentProps<typeof Primitiva.Provider>) => (
  <Primitiva.Provider delayDuration={delayDuration} {...props} />
)
export const Tooltip = Primitiva.Root
export const TooltipTrigger = Primitiva.Trigger

export function TooltipContent({
  className,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof Primitiva.Content>) {
  return (
    <Primitiva.Portal>
      <Primitiva.Content
        sideOffset={sideOffset}
        className={cn(
          'bg-foreground text-card text-meta rounded-dica z-50 w-fit px-2.5 py-1.5 font-medium',
          className,
        )}
        {...props}
      />
    </Primitiva.Portal>
  )
}
