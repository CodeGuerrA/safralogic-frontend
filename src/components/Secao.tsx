import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'

interface SecaoProps {
  readonly titulo: string
  readonly contagem?: number
  /**
   * Ação da seção: botão secundário (contornado), para não competir com a ação
   * principal da ficha. Sem borda ele só parecia botão no hover, e no celular
   * não existe hover.
   */
  readonly acao?: {
    rotulo: string
    aoClicar: () => void
    icone?: LucideIcon
    /** Desabilitada, a seção explica o motivo no conteúdo. */
    desabilitada?: boolean
  }
  /** Ações extras ao lado (quando a seção tem mais de uma). */
  readonly extras?: ReactNode
  readonly children: ReactNode
}

/** Seção de ficha, como no protótipo: título com contagem, ação neutra à direita. */
export function Secao({ titulo, contagem, acao, extras, children }: SecaoProps) {
  const Icone = acao?.icone ?? Plus
  return (
    <section className="space-y-2">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="text-secao font-semibold">
          {titulo}
          {contagem !== undefined && (
            <span className="text-muted-foreground ml-2 font-normal tabular-nums">
              {contagem}
            </span>
          )}
        </h2>
        <div className="flex flex-wrap items-center gap-1">
          {extras}
          {acao && (
            <button
              type="button"
              onClick={acao.aoClicar}
              disabled={acao.desabilitada}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              <Icone className="size-4" aria-hidden />
              {acao.rotulo}
            </button>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}
