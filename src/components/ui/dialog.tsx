import * as Primitiva from '@radix-ui/react-dialog'
import type { ComponentProps } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Modal sobre Radix: foco preso, ESC/clique-fora fecham, ARIA correto de
 * fábrica. O legado montava isto com os modais do Bootstrap.
 */
export const Dialog = Primitiva.Root
export const DialogTrigger = Primitiva.Trigger
export const DialogClose = Primitiva.Close

export function DialogContent({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitiva.Content>) {
  return (
    <Primitiva.Portal>
      <Primitiva.Overlay className="overlay-modal fixed inset-0 z-50 bg-slate-950/60" />
      <Primitiva.Content
        className={cn(
          'conteudo-modal bg-card border-border fixed top-1/2 left-1/2 z-50 max-h-[calc(100%-4rem)] w-full max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border p-6 shadow-lg shadow-black/5',
          className,
        )}
        {...props}
      >
        {children}
        <Primitiva.Close
          aria-label="Fechar"
          className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring absolute top-4 right-4 grid size-8 place-items-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <X className="size-4" aria-hidden />
        </Primitiva.Close>
      </Primitiva.Content>
    </Primitiva.Portal>
  )
}

/**
 * Variante ancorada, para o assistente de IA: o `DialogContent` normal é
 * `modal` (trava foco, bloqueia ponteiro no resto da página) e centralizado
 * — o assistente precisa do oposto, ficar aberto num canto enquanto o
 * usuário continua navegando o app por trás. Aditivo, não mexe no
 * `DialogContent` que as outras telas já usam.
 */
export function DialogContentAncorado({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitiva.Content>) {
  return (
    <Primitiva.Portal>
      <Primitiva.Content
        className={cn(
          'bg-card border-border rounded-modal fixed right-4 bottom-4 z-50 flex max-h-[calc(100dvh-6rem)] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden border shadow-2xl outline-none sm:right-6 sm:bottom-6 sm:max-h-[calc(100dvh-7rem)]', // design-ok: o contêiner do diálogo só recebe foco programático; o Radix leva o foco ao primeiro campo
          className,
        )}
        {...props}
      >
        {children}
      </Primitiva.Content>
    </Primitiva.Portal>
  )
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('space-y-1.5 pr-6', className)} {...props} />
}

export function DialogTitle({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Title>) {
  return <Primitiva.Title className={cn('text-lg font-semibold', className)} {...props} />
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Description>) {
  return (
    <Primitiva.Description
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  )
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('mt-6 flex flex-wrap justify-end gap-2', className)} {...props} />
  )
}
