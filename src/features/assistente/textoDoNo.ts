import { isValidElement, type ReactNode } from 'react'

/** Texto puro de um nó React (o que o `react-markdown` entrega como `children`), sem os elementos. */
export function textoDoNo(no: ReactNode): string {
  if (typeof no === 'string' || typeof no === 'number') return String(no)
  if (Array.isArray(no)) return no.map(textoDoNo).join('')
  if (isValidElement<{ children?: ReactNode }>(no)) return textoDoNo(no.props.children)
  return ''
}
