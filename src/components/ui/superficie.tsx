import { createContext, useContext, type ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const DentroDaSuperficie = createContext(false)

const MOLDURA = 'bg-card border-border rounded-cartao border'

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
}: {
  readonly titulo: string
  /** Some enquanto carrega, em vez de mostrar 0. */
  readonly contagem?: number
}) {
  return (
    <div className="bg-muted/60 border-border flex min-h-12 items-center border-b px-4 sm:px-6">
      <h2 className="text-corpo font-medium">
        {titulo}
        {contagem !== undefined && (
          <span className="text-muted-foreground ml-2 font-normal tabular-nums">
            {contagem}
          </span>
        )}
      </h2>
    </div>
  )
}

/** Classes da moldura de um bloco: a moldura de cartão fora da superfície, nada dentro dela. */
export function useMoldura() {
  return useContext(DentroDaSuperficie) ? '' : MOLDURA
}
