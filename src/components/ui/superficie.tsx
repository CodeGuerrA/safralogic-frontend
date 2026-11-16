import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
// Contexto e hook ficam em arquivo próprio: este exporta só componentes (Fast Refresh).
import { DentroDaSuperficie, MOLDURA } from './moldura'

/**
 * Superfície branca de conteúdo (a "pasta" das abas da ficha). O que fica
 * dentro dela não desenha a própria moldura: lista, tabela, ficha e aviso se
 * separam por filete e espaço, sem cartão dentro de cartão.
 */
export function Superficie({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn(MOLDURA, 'overflow-hidden', className)} {...props}>
      <DentroDaSuperficie.Provider value={true}>{children}</DentroDaSuperficie.Provider>
    </div>
  )
}

/**
 * Faixa de título da superfície quando ela tem um assunto só (sem abas): a
 * mesma faixa tingida das abas, com o título e a contagem, para a ficha que
 * tem abas e a que não tem parecerem da mesma família.
 */
export function SuperficieTitulo({
  titulo,
  contagem,
  acoes,
}: {
  readonly titulo: string
  /** Some enquanto carrega, em vez de mostrar 0. */
  readonly contagem?: number
  /** Ações da caixa, à direita da faixa (ex.: Editar e Excluir da ficha). */
  readonly acoes?: ReactNode
}) {
  return (
    <div className="bg-muted/60 border-border flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-(--ring-reach) sm:px-6">
      <h2 className="text-corpo font-medium">
        {titulo}
        {contagem !== undefined && (
          <span className="text-muted-foreground ml-2 font-normal tabular-nums">
            {contagem}
          </span>
        )}
      </h2>
      {acoes}
    </div>
  )
}
