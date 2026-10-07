import { cn } from '@/lib/utils'

interface AvatarProps {
  readonly nome: string
  readonly className?: string
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : ''
  return (primeira + ultima).toUpperCase()
}

/**
 * Iniciais em círculo, como âncora visual da linha.
 *
 * Neutro, como no protótipo aprovado (UI-04). A versão anterior pintava cada nome
 * com uma cor de operação e texto branco: reprovava no AA (3,2:1 no laranja) e
 * fazia a lista parecer o calendário, onde cor quer dizer tipo de operação.
 */
export function Avatar({ nome, className }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'bg-muted text-foreground text-meta grid size-10 shrink-0 place-items-center rounded-full font-semibold',
        className,
      )}
    >
      {iniciais(nome)}
    </span>
  )
}
