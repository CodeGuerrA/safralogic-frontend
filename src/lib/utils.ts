import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/*
 * O tailwind-merge só resolve conflito de classe que ele conhece. Sem isto, `text-meta`
 * é lido como cor e some ao lado de `text-muted-foreground`, e `rounded-botao` perde
 * para o `rounded-lg` da variante. Os nomes vêm do @theme da identidade em index.css.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['legenda', 'meta', 'corpo', 'destaque', 'secao', 'titulo', 'numero'] },
      ],
      rounded: [{ rounded: ['selo', 'dica', 'controle', 'botao', 'cartao', 'modal'] }],
    },
  },
})

/** Junta classes condicionais resolvendo conflitos do Tailwind (última vence). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
