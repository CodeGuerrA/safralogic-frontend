import * as Primitiva from '@radix-ui/react-dropdown-menu'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Menu suspenso sobre Radix: foco preso, navegação por teclado, ESC para
 * fechar e ARIA corretos vêm de fábrica. O legado montava isso com Bootstrap
 * e a acessibilidade dependia de lembrar dos atributos.
 */
export const DropdownMenu = Primitiva.Root
export const DropdownMenuTrigger = Primitiva.Trigger

export function DropdownMenuContent({
  className,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof Primitiva.Content>) {
  return (
    <Primitiva.Portal>
      <Primitiva.Content
        sideOffset={sideOffset}
        className={cn(
          'bg-popover text-popover-foreground border-border z-50 min-w-52 overflow-hidden rounded-xl border p-1.5 shadow-lg',
          'menu-suspenso',
          className,
        )}
        {...props}
      />
    </Primitiva.Portal>
  )
}

export function DropdownMenuItem({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Item>) {
  return (
    <Primitiva.Item
      className={cn(
        'flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors outline-none', // design-ok: o foco do item é o fundo destacado (data-highlighted), padrão de menu WAI-ARIA
        'focus:bg-muted data-[highlighted]:bg-muted',
        '[&_svg]:text-muted-foreground [&_svg]:size-4',
        className,
      )}
      {...props}
    />
  )
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Separator>) {
  return (
    <Primitiva.Separator
      className={cn('bg-border -mx-1.5 my-1.5 h-px', className)}
      {...props}
    />
  )
}

export function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Label>) {
  return <Primitiva.Label className={cn('px-3 py-2', className)} {...props} />
}
