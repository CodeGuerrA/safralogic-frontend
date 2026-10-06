import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/*
 * O tailwind-merge só resolve conflito de classe que ele conhece. Sem isto, `text-meta`
 * é lido como cor e some ao lado de `text-muted-foreground`, e `rounded-botao` perde
 * para o `rounded-lg` da variante. As chaves são os namespaces do @theme (`--text-*`,
 * `--radius-*`) da identidade em index.css, como o tailwind-merge 3 espera.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['legenda', 'meta', 'corpo', 'destaque', 'secao', 'titulo', 'numero'],
      radius: ['selo', 'dica', 'controle', 'botao', 'cartao', 'modal'],
    },
  },
})

/** Junta classes condicionais resolvendo conflitos do Tailwind (última vence). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
