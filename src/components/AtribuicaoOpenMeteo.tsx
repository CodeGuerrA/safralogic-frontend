import { cn } from '@/lib/utils'

const CLASSE_LINK =
  'text-primary hover:text-primary-hover rounded-controle inline-flex min-h-11 items-center underline underline-offset-4 lg:min-h-0'

/**
 * Crédito obrigatório dos dados da Open-Meteo: a licença CC BY 4.0 (seção 3(a)(1)(C))
 * pede o nome da fonte e o link da licença. Fica FORA de qualquer região `aria-live`.
 * Fonte única: o painel de risco da operação e a previsão da fazenda usam este componente.
 */
export function AtribuicaoOpenMeteo({ className }: { readonly className?: string }) {
  return (
    <p className={cn('text-meta text-muted-foreground flex flex-wrap items-center gap-x-1', className)}>
      Dados:{' '}
      <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer" className={CLASSE_LINK}>
        Open-Meteo
      </a>
      , licença{' '}
      <a
        href="https://creativecommons.org/licenses/by/4.0/"
        target="_blank"
        rel="noopener noreferrer"
        className={CLASSE_LINK}
      >
        CC BY 4.0
      </a>
    </p>
  )
}
