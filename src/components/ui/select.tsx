import * as Primitiva from '@radix-ui/react-select'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/*
 * Select do Radix adaptado aos tokens do projeto. O código do catálogo usava
 * as classes do tailwindcss-animate (Tailwind v3); aqui a animação reusa a
 * mesma classe `.menu-suspenso` definida no index.css.
 */

export const Select = Primitiva.Root
export const SelectValue = Primitiva.Value
export const SelectGroup = Primitiva.Group

/** Cabeçalho de um grupo de opções — é título, não item selecionável. */
export function SelectLabel({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Label>) {
  return (
    <Primitiva.Label
      className={cn(
        'text-muted-foreground px-3 py-1.5 text-xs font-semibold',
        className,
      )}
      {...props}
    />
  )
}

export function SelectTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof Primitiva.Trigger>) {
  return (
    <Primitiva.Trigger
      className={cn(
        'border-input bg-card flex h-11 items-center justify-between gap-2 rounded-controle border px-3 text-sm transition-colors',
        'focus-visible:border-primary',
        'disabled:cursor-not-allowed disabled:opacity-60 [&>span]:truncate',
        className,
      )}
      {...props}
    >
      {children}
      <Primitiva.Icon asChild>
        <ChevronDown className="text-muted-foreground size-4 shrink-0" aria-hidden />
      </Primitiva.Icon>
    </Primitiva.Trigger>
  )
}

export function SelectContent({
  className,
  children,
  position = 'popper',
  ...props
}: ComponentProps<typeof Primitiva.Content>) {
  return (
    <Primitiva.Portal>
      <Primitiva.Content
        position={position}
        sideOffset={6}
        className={cn(
          'bg-popover text-popover-foreground border-border menu-suspenso z-50 max-h-96 max-w-(--radix-select-content-available-width) min-w-(--radix-select-trigger-width) overflow-hidden rounded-xl border p-1.5 shadow-lg',
          className,
        )}
        {...props}
      >
        <Primitiva.Viewport>{children}</Primitiva.Viewport>
      </Primitiva.Content>
    </Primitiva.Portal>
  )
}

export function SelectItem({
  className,
  children,
  descricao,
  ...props
}: ComponentProps<typeof Primitiva.Item> & {
  /** Segunda linha da opção. Fica fora do texto que o campo mostra depois de escolher. */
  descricao?: ReactNode
}) {
  const descricaoId = useId()
  return (
    <Primitiva.Item
      aria-describedby={descricao ? descricaoId : undefined}
      className={cn(
        'relative flex cursor-pointer items-center rounded-controle py-2 pr-3 pl-8 text-sm outline-none select-none', // design-ok: o foco da opção é o fundo destacado (data-highlighted), padrão de listbox WAI-ARIA
        'data-[highlighted]:bg-muted data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        descricao && 'min-h-11',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2 grid size-4 place-items-center">
        <Primitiva.ItemIndicator>
          <Check className="text-primary size-4" aria-hidden />
        </Primitiva.ItemIndicator>
      </span>
      {descricao ? (
        <span className="min-w-0">
          <Primitiva.ItemText>{children}</Primitiva.ItemText>
          <span id={descricaoId} className="text-meta text-muted-foreground block">
            {descricao}
          </span>
        </span>
      ) : (
        <Primitiva.ItemText>{children}</Primitiva.ItemText>
      )}
    </Primitiva.Item>
  )
}
