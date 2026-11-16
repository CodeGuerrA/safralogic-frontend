import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useMoldura } from '@/components/ui/moldura'

interface AvisoProps {
  readonly icone: LucideIcon
  readonly titulo: string
  readonly texto?: ReactNode
  /** O próximo passo: vazio pede cadastro, erro pede tentar de novo, busca pede limpar. */
  readonly acao?: ReactNode
  readonly className?: string
  /** Dentro de uma seção que já tem h2, use h3 para não aninhar o mesmo nível. */
  readonly nivelDoTitulo?: 'h2' | 'h3'
}

/** Estado de tela sem conteúdo (vazio, erro, busca sem resultado), no padrão do protótipo. */
export function Aviso({ icone: Icone, titulo, texto, acao, className, nivelDoTitulo: Titulo = 'h2' }: AvisoProps) {
  const moldura = useMoldura()
  return (
    <div
      className={cn(
        moldura,
        'flex flex-col items-center px-6 py-14 text-center',
        className,
      )}
    >
      <span className="bg-muted mb-4 grid size-12 place-items-center rounded-full">
        <Icone className="text-muted-foreground size-6" aria-hidden />
      </span>
      <Titulo className="text-destaque font-semibold">{titulo}</Titulo>
      {texto && <p className="text-corpo text-muted-foreground mt-1 max-w-md">{texto}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  )
}
