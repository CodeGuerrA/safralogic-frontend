import { AlertTriangle } from 'lucide-react'
import type { RiscoZarc } from '@/api/tipos'
import { rotuloDoRisco } from './janela'

/** O risco do decêndio, escrito; sem indicação de plantio vem com ícone de alerta e a cor de aviso. */
export function SituacaoDoRisco({ risco }: { readonly risco: RiscoZarc }) {
  const texto = rotuloDoRisco(risco)
  const frase = texto.charAt(0).toUpperCase() + texto.slice(1)
  if (risco !== 0) return <span className="font-normal">{frase}</span>
  return (
    <span className="text-warning-strong flex items-start gap-2">
      <AlertTriangle className="mt-1 size-4 shrink-0" aria-hidden />
      <span>{frase}</span>
    </span>
  )
}
