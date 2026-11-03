import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useMoldura } from '@/components/ui/superficie'

interface DadosFichaProps {
  readonly itens: readonly { readonly rotulo: string; readonly valor: ReactNode }[]
}

/** Lista de rótulo e valor da ficha ("Solo: Latossolo"), num cartão (sem ele dentro de uma superfície). */
export function DadosFicha({ itens }: DadosFichaProps) {
  const moldura = useMoldura()
  return (
    <dl className={cn(moldura, 'divide-border divide-y')}>
      {itens.map(({ rotulo, valor }) => (
        <div key={rotulo} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 px-4 py-3">
          <dt className="text-meta text-muted-foreground pt-0.5">{rotulo}</dt>
          <dd className="text-corpo min-w-0 break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
