import { useSyncExternalStore } from 'react'

/** A partir de xl (1280 px): o corte em que a calculadora passa a duas colunas. */
const CONSULTA = '(min-width: 1280px)'

function inscrever(avisar: () => void) {
  const consulta = globalThis.matchMedia(CONSULTA)
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

export function useTelaLarga() {
  return useSyncExternalStore(inscrever, () => globalThis.matchMedia(CONSULTA).matches)
}
