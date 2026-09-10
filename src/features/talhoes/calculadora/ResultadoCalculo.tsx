import type { ReactNode } from 'react'
import { BookOpen } from 'lucide-react'
import type { ReferenciaMetodo } from '@/api/tipos'
import { formatarDecimal } from '@/lib/formatadores'

export interface ItemResultado {
  readonly rotulo: string
  /**
   * String ou número: o backend serializa BigDecimal como número JSON, e
   * `formatarDecimal` aceita as duas formas. Tipar só como string obrigava o
   * chamador a pré-formatar — e formatar duas vezes vira NaN.
   */
  readonly valor: string | number | null | undefined
  readonly unidade?: string
  /** Number principal do cálculo — é o que o agrônomo leva para a recomendação. */
  readonly destaque?: boolean
  readonly ausenteExplicacao?: string
}

interface ResultadoCalculoProps {
  readonly itens: readonly ItemResultado[]
  readonly metodo: ReferenciaMetodo
  readonly children?: ReactNode
}

/**
 * Resultado sempre acompanhado da metodologia.
 *
 * A comparação de `valor` é frouxa (`== null`) de propósito: o backend omite
 * campos nulos, então "não calculado" chega como chave ausente, não como null. A fonte fica em `<details>`
 * fechado: quem já confia no método não precisa relê-lo a cada cálculo, e quem
 * vai assinar a recomendação alcança em um clique.
 */
export function ResultadoCalculo({ itens, metodo, children }: ResultadoCalculoProps) {
  return (
    <section aria-live="polite" className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-2">
        {itens.map((item) => (
          <div
            key={item.rotulo}
            className={
              item.destaque
                ? 'bg-primary/5 ring-primary/20 rounded-lg px-4 py-3 ring-1'
                : 'bg-muted/40 rounded-lg px-4 py-3'
            }
          >
            <dt className="text-muted-foreground text-xs">{item.rotulo}</dt>
            <dd
              className={
                item.destaque
                  ? 'text-primary mt-0.5 text-xl font-semibold tabular-nums'
                  : 'text-foreground mt-0.5 text-base font-medium tabular-nums'
              }
            >
              {item.valor == null ? (
                <span className="text-muted-foreground text-sm font-normal">
                  {item.ausenteExplicacao ?? 'não calculado'}
                </span>
              ) : (
                <>
                  {formatarDecimal(item.valor)}
                  {item.unidade && (
                    <span className="text-muted-foreground ml-1 text-xs font-normal">
                      {item.unidade}
                    </span>
                  )}
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>

      {children}

      <details className="border-border rounded-lg border">
        <summary className="text-foreground flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium">
          <BookOpen className="size-4 shrink-0" aria-hidden />
          Como foi calculado
        </summary>
        <div className="text-muted-foreground space-y-3 border-t px-4 py-3 text-xs">
          <p className="text-foreground font-mono text-[0.7rem] break-words">
            {metodo.formula}
          </p>
          <p>
            <span className="text-foreground font-medium">Fonte: </span>
            {metodo.source}
          </p>
          <div>
            <span className="text-foreground font-medium">Premissas</span>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {metodo.assumptions.map((premissa) => (
                <li key={premissa}>{premissa}</li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </section>
  )
}
