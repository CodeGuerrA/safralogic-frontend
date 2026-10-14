import type { ReactNode } from 'react'

interface FormSectionProps {
  /** Posição no cadastro; o número diz a ordem em que se preenche. */
  readonly number: number
  readonly title: string
  /** Uma frase: o que a seção pede e por quê. */
  readonly description: string
  readonly optional?: boolean
  readonly children: ReactNode
}

/**
 * Seção numerada dos cadastros, como no "Agendar visita" da Emater e na
 * "Nova despesa" do OrqObras: faixa com número, título e uma frase, e os
 * campos abaixo. O número é sequência de preenchimento, não enfeite.
 */
export function FormSection({ number, title, description, optional = false, children }: FormSectionProps) {
  const id = `secao-${number}-${title.toLowerCase().replaceAll(/\W+/g, '-')}`
  return (
    <section aria-labelledby={id} className="border-border border-b last:border-b-0">
      <div className="bg-muted/60 border-border flex items-start gap-3 border-b px-5 py-3.5">
        <span
          aria-hidden
          className="border-input bg-card text-meta text-foreground mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border font-semibold tabular-nums"
        >
          {number}
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={id} className="text-corpo font-semibold">
            {title}
          </h3>
          <p className="text-meta text-muted-foreground">{description}</p>
        </div>
        {optional && (
          <span className="border-border bg-card text-meta text-muted-foreground rounded-controle shrink-0 border px-2 py-0.5">
            Opcional
          </span>
        )}
      </div>
      <div className="space-y-5 px-5 py-5">{children}</div>
    </section>
  )
}
