import { createContext, useContext } from 'react'

/** Verdadeiro dentro de uma Superficie: o que fica dentro não desenha a própria moldura. */
export const DentroDaSuperficie = createContext(false)

export const MOLDURA = 'bg-card border-border rounded-cartao border'

/** Classes da moldura de um bloco: a moldura de cartão fora da superfície, nada dentro dela. */
export function useMoldura() {
  return useContext(DentroDaSuperficie) ? '' : MOLDURA
}
