import { ExternalLink } from 'lucide-react'
import type { ComponentProps } from 'react'
import { dominioDe, nomeDaFonte } from './fontes'
import { textoDoNo } from './textoDoNo'

/**
 * Cada fonte da seção "Fontes" vira um chip clicável: o nome (o texto do link) e, ao lado, o
 * domínio. O chip tem forma de botão (borda, fundo e raio do projeto, não pílula) e alvo de
 * 44 px abaixo de 1024 px.
 */
export function ChipDeFonte({ href, children }: ComponentProps<'a'>) {
  const nome = nomeDaFonte(textoDoNo(children), href)
  const dominio = dominioDe(href)
  // Endereço que não é http(s) (javascript:, vazio) nunca vira link: fica o nome como texto.
  if (dominio === null) return <span className="text-sm">{nome}</span>
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="border-border bg-card text-foreground hover:bg-muted inline-flex min-h-9 max-w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-sm no-underline transition-colors duration-150 ease-out max-lg:min-h-11"
    >
      <span className="min-w-0 truncate font-medium">{nome}</span>
      {dominio !== nome && (
        <span className="text-muted-foreground text-meta min-w-0 truncate">{dominio}</span>
      )}
      <ExternalLink className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
      {' '}
<span className="sr-only">(abre em nova aba)</span>
    </a>
  )
}

export function ListaDeFontes({ children }: ComponentProps<'ul'>) {
  return <ul className="my-2 flex list-none flex-wrap gap-2 p-0">{children}</ul>
}

export function ItemDeFonte({ children }: ComponentProps<'li'>) {
  return <li className="max-w-full min-w-0">{children}</li>
}
