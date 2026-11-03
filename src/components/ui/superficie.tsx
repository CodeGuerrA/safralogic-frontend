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

/** Classes da moldura de um bloco: a moldura de cartão fora da superfície, nada dentro dela. */
export function useMoldura() {
  return useContext(DentroDaSuperficie) ? '' : MOLDURA
}
