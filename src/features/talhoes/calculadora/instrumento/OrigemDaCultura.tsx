import { Info, PencilLine, Sprout } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { OrigemDoValor } from './origemPelaCultura'

const ICONE = { cultura: Sprout, alterado: PencilLine, motivo: Info } as const

/**
 * De onde veio o valor do campo, dentro da ajuda dele: a cultura do talhão e o
 * manual, o aviso de que o agrônomo trocou, ou por que o manual não deu valor.
 * Inline (span), porque a ajuda do campo é um parágrafo.
 */
export function OrigemDaCultura({ origem }: { readonly origem: OrigemDoValor | null }) {
  if (!origem) return null
  const Icone = ICONE[origem.tipo]
  return (
    <span
      className={cn(
        'flex items-start gap-1.5',
        origem.tipo === 'cultura' ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      <Icone
        className={cn(
          'mt-px size-3.5 shrink-0',
          origem.tipo === 'cultura' && 'text-primary',
        )}
        aria-hidden
      />
      <span>
        {origem.texto}
        {origem.nota ? ` ${origem.nota}` : ''}
      </span>
    </span>
  )
}
