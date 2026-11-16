import { cn } from '@/lib/utils'

/**
 * O símbolo do SafraLogic: um grão com a linha de crescimento dentro, a colheita e o
 * resultado num desenho só (escolha do Carlos entre três propostas, 16/11/2026). Traço
 * único na cor do texto, como os ícones do Lucide, para morar igual no menu, no
 * cabeçalho do celular, no login e no favicon (public/favicon.svg repete o desenho:
 * mudar um é mudar o outro).
 */
export function SimboloSafraLogic({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('size-5', className)}
      aria-hidden
    >
      <path
        strokeWidth={2}
        d="M12 2.8c4.6 2.6 6.6 6.4 6.6 9.7 0 4.3-3 7.7-6.6 8.7-3.6-1-6.6-4.4-6.6-8.7 0-3.3 2-7.1 6.6-9.7Z"
      />
      <path strokeWidth={1.75} d="m8.4 15 2.4-2.6 2 1.4 2.8-3.6" />
    </svg>
  )
}

interface MarcaProps {
  readonly className?: string
  /** No fundo verde a placa clareia um tom; no fundo claro ela é o verde da moldura. */
  readonly sobre?: 'escuro' | 'claro'
}

/** Marca completa: o símbolo numa placa da moldura e o nome. */
export function MarcaSafraLogic({ className, sobre = 'escuro' }: MarcaProps) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'text-sidebar-active rounded-controle grid size-9 shrink-0 place-items-center',
          sobre === 'escuro' ? 'bg-sidebar-selecionado' : 'bg-sidebar',
        )}
      >
        <SimboloSafraLogic />
      </span>
      <span
        className={cn(
          'text-destaque font-semibold tracking-tight',
          sobre === 'escuro' ? 'text-sidebar-foreground' : 'text-foreground',
        )}
      >
        SafraLogic
      </span>
    </span>
  )
}
