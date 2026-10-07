import type { ReactNode } from 'react'

interface CabecalhoPaginaProps {
  readonly titulo: string
  /** Uma linha de apoio: quantos registros, ou o que a tela faz. */
  readonly descricao?: ReactNode
  /** A ação principal da tela; no celular ocupa a largura toda. */
  readonly acao?: ReactNode
}

/** Título da página, como no protótipo aprovado: o cabeçalho do app só tem menu e assistente. */
export function CabecalhoPagina({ titulo, descricao, acao }: CabecalhoPaginaProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-titulo font-semibold text-balance">{titulo}</h1>
        {descricao && (
          <p className="text-corpo text-muted-foreground mt-1">{descricao}</p>
        )}
      </div>
      {acao && <div className="shrink-0 *:w-full sm:*:w-auto">{acao}</div>}
    </div>
  )
}
