import * as Primitiva from '@radix-ui/react-dialog'
import type { ComponentProps, CSSProperties } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Gaveta lateral: o Sheet do shadcn sobre o mesmo Dialog do Radix do modal, então
 * Esc, toque fora, foco preso e volta do foco ao botão que abriu vêm de fábrica.
 * Adaptado do registro new-york-v4 para os pacotes @radix-ui/* do projeto e para
 * animação em CSS (index.css) no lugar do tw-animate-css.
 */
export const Sheet = Primitiva.Root
export const SheetTrigger = Primitiva.Trigger
export const SheetClose = Primitiva.Close
export const SheetTitle = Primitiva.Title
export const SheetDescription = Primitiva.Description

interface SheetContentProps extends ComponentProps<typeof Primitiva.Content> {
  readonly lado?: 'esquerda' | 'direita' | 'baixo'
}

export function SheetContent({
  lado = 'esquerda',
  className,
  children,
  ...props
}: Readonly<SheetContentProps>) {
  return (
    <Primitiva.Portal>
      <Primitiva.Overlay className="overlay-modal fixed inset-0 z-50 bg-veu-modal" />
      <Primitiva.Content
        style={
          { '--gaveta-origem': lado === 'esquerda' ? '-100%' : '100%' } as CSSProperties
        }
        className={cn(
          'bg-card text-foreground fixed z-50 flex flex-col shadow-xl outline-none', // design-ok: a gaveta só recebe foco programático; o Radix leva o foco ao primeiro item
          lado === 'baixo'
            ? 'conteudo-gaveta-baixo border-border inset-x-0 bottom-0 max-h-[80dvh] rounded-t-cartao border-t'
            : 'conteudo-gaveta inset-y-0 w-[min(20rem,85vw)]',
          lado === 'esquerda' && 'border-border left-0 border-r',
          lado === 'direita' && 'border-border right-0 border-l',
          className,
        )}
        {...props}
      >
        {children}
        <Primitiva.Close
          aria-label="Fechar"
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full opacity-80 transition hover:bg-black/10 hover:opacity-100"
        >
          <X className="size-5" aria-hidden />
        </Primitiva.Close>
      </Primitiva.Content>
    </Primitiva.Portal>
  )
}
