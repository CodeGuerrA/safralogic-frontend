import * as Primitiva from '@radix-ui/react-tabs'
import { useEffect, useRef, type ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Tabs = Primitiva.Root

/**
 * Faixa das abas, no topo da superfície: fundo levemente tingido (o mesmo da
 * faixa de seção dos cadastros) e filete embaixo. Rola na horizontal dentro
 * dela mesma quando não cabe (celular), sem empurrar a página para o lado, e
 * traz a aba aberta para dentro da faixa (link direto para uma aba do fim).
 */
export function TabsList({ className, ...props }: ComponentProps<typeof Primitiva.List>) {
  const lista = useRef<HTMLDivElement>(null)

  // Rola só a faixa, na horizontal: scrollIntoView mexeria também na página.
  useEffect(() => {
    const faixa = lista.current
    const aberta = faixa?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
    if (!faixa || !aberta) return
    const fim = aberta.offsetLeft + aberta.offsetWidth
    if (aberta.offsetLeft < faixa.scrollLeft) faixa.scrollLeft = aberta.offsetLeft
    else if (fim > faixa.scrollLeft + faixa.clientWidth)
      faixa.scrollLeft = fim - faixa.clientWidth
  })

  return (
    <Primitiva.List
      ref={lista}
      className={cn(
        'bg-muted/60 border-border relative flex [scrollbar-width:none] overflow-x-auto overscroll-x-contain border-b px-1 sm:px-2',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Aba: texto e contagem. A aberta fica branca, como a superfície embaixo, com
 * a marca verde colada no conteúdo; a aba "abre" no painel. Só a cor muda
 * (150 ms): troca de aba acontece dezenas de vezes por dia, e movimento maior
 * ali só atrasaria quem usa. O anel de foco é interno, porque a faixa rola e
 * cortaria um anel por fora.
 */
export function TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Trigger>) {
  return (
    <Primitiva.Trigger
      className={cn(
        'text-corpo text-muted-foreground hover:text-foreground focus-visible:ring-ring data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:border-primary -mb-px flex min-h-12 shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent px-3 font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset sm:px-4',
        className,
      )}
      {...props}
    />
  )
}

/** Conteúdo da aba, com o respiro da superfície. */
export function TabsContent({
  className,
  ...props
}: ComponentProps<typeof Primitiva.Content>) {
  return (
    <Primitiva.Content
      className={cn(
        'focus-visible:ring-ring p-4 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset sm:p-6',
        className,
      )}
      {...props}
    />
  )
}
