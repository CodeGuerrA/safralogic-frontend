import type { ReactNode } from 'react'

interface DadosFichaProps {
  readonly itens: readonly { readonly rotulo: string; readonly valor: ReactNode }[]
}

/** Lista de rótulo e valor da ficha ("Solo: Latossolo"), num cartão. */
export function DadosFicha({ itens }: DadosFichaProps) {
  return (
    <dl className="bg-card border-border rounded-cartao divide-border divide-y border">
      {itens.map(({ rotulo, valor }) => (
        <div key={rotulo} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 px-4 py-3">
          <dt className="text-meta text-muted-foreground pt-0.5">{rotulo}</dt>
          <dd className="text-corpo min-w-0 break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
