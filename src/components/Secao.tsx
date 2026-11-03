import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

export interface AcaoDaSecao {
  readonly rotulo: string
  readonly aoClicar: () => void
  readonly icone?: LucideIcon
  /** Desabilitada, a seção explica o motivo no conteúdo. */
  readonly desabilitada?: boolean
  /** Verde: quando a seção ocupa a tela sozinha (numa aba), a ação dela é a principal. */
  readonly principal?: boolean
}

/**
 * Botão de ação de seção: contornado (para não competir com a ação principal da
 * ficha) ou verde quando é a principal. Sem borda ele só parecia botão no hover,
 * e no celular não existe hover. Exportado para a aba pô-lo na linha da busca.
 */
export function BotaoDaSecao({
  acao,
  tamanho = acao.principal ? 'md' : 'sm',
}: {
  readonly acao: AcaoDaSecao
  /** Na aba, os botões lado a lado têm a mesma altura (md). */
  readonly tamanho?: 'sm' | 'md'
}) {
  const Icone = acao.icone ?? Plus
  return (
    <button
      type="button"
      onClick={acao.aoClicar}
      disabled={acao.desabilitada}
      className={buttonVariants({
        variant: acao.principal ? 'primary' : 'secondary',
        size: tamanho,
      })}
    >
      <Icone className="size-4" aria-hidden />
      {acao.rotulo}
    </button>
  )
}

interface SecaoProps {
  readonly titulo: string
  readonly contagem?: number
  /** Ação da seção, à direita do título (ver BotaoDaSecao). */
  readonly acao?: AcaoDaSecao
  /** Ações extras ao lado (quando a seção tem mais de uma). */
  readonly extras?: ReactNode
  /**
   * Dentro de uma aba, a aba já diz o assunto e a contagem: o título some da
   * tela (fica para o leitor de tela) e as ações vão para a direita. Sem ação,
   * a linha do título não ocupa espaço.
   */
  readonly tituloOculto?: boolean
  readonly children: ReactNode
}

/** Seção de ficha, como no protótipo: título com contagem, ação neutra à direita. */
export function Secao({
  titulo,
  contagem,
  acao,
  extras,
  tituloOculto = false,
  children,
}: SecaoProps) {
  const cabecalho = (
    <h2 className={cn('text-secao font-semibold', tituloOculto && 'sr-only')}>
      {titulo}
      {contagem !== undefined && (
        <span className="text-muted-foreground ml-2 font-normal tabular-nums">
          {contagem}
        </span>
      )}
    </h2>
  )
  if (tituloOculto && !acao && !extras) {
    return (
      <section className="space-y-2">
        {cabecalho}
        {children}
      </section>
    )
  }
  return (
    <section className="space-y-2">
      <div
        className={cn(
          'flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1',
          tituloOculto ? 'justify-end' : 'justify-between',
        )}
      >
        {cabecalho}
        {/* A ação da seção vem antes dos extras: o verde (principal) fica na ponta direita. */}
        <div className="flex flex-wrap items-center gap-2">
          {acao && <BotaoDaSecao acao={acao} />}
          {extras}
        </div>
      </div>
      {children}
    </section>
  )
}
