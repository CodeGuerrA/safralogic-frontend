import { useSyncExternalStore } from 'react'

/**
 * A partir de xl: o corte em que a calculadora passa a duas colunas. É o `--breakpoint-xl`
 * do Tailwind (80rem), o mesmo das classes `xl:` do Instrumento; o teste deste hook trava
 * a igualdade, então mudar o breakpoint no tema obriga a mudar aqui.
 */
export const LARGURA_DA_TELA_LARGA = 1280

const CONSULTA = `(min-width: ${LARGURA_DA_TELA_LARGA}px)`

function inscrever(avisar: () => void) {
  const consulta = globalThis.matchMedia(CONSULTA)
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

export function useTelaLarga() {
  return useSyncExternalStore(inscrever, () => globalThis.matchMedia(CONSULTA).matches)
}
