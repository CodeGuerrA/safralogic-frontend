import { useSyncExternalStore } from 'react'

/** Abaixo de md (768 px): o mesmo corte que o Tailwind usa para celular. */
const CONSULTA = '(max-width: 767.98px)'

function inscrever(avisar: () => void) {
  const consulta = globalThis.matchMedia(CONSULTA)
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

export function useCelular() {
  return useSyncExternalStore(inscrever, () => globalThis.matchMedia(CONSULTA).matches)
}
