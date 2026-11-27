import { Check, Loader2, X } from 'lucide-react'
import { createElement } from 'react'
import { cn } from '@/lib/utils'
import { FERRAMENTA_PADRAO, iconeDaFerramenta } from './ferramentas'
import type { FerramentaUsada } from './tipos'

const TEXTO_ESTADO: Record<'concluida' | 'erro', string> = {
  concluida: 'Concluído',
  erro: 'Falhou',
}

interface CartaoFerramentaProps {
  readonly ferramenta: FerramentaUsada
}

export function CartaoFerramenta({ ferramenta }: CartaoFerramentaProps) {
  const rotulo = ferramenta.rotulo ?? FERRAMENTA_PADRAO.rotulo
  const carregando = ferramenta.carregando ?? FERRAMENTA_PADRAO.carregando

  return (
    <div
      className={cn(
        'border-border/60 bg-background/60 flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-xs',
        ferramenta.estado === 'erro' && 'border-destructive/40',
      )}
    >
      <span className="bg-muted text-muted-foreground grid size-6 shrink-0 place-items-center rounded-md">
        {createElement(iconeDaFerramenta(ferramenta.icone), { className: 'size-3.5', 'aria-hidden': true })}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{rotulo}</p>
        <p className="text-muted-foreground truncate">
          {ferramenta.estado === 'executando' ? carregando : TEXTO_ESTADO[ferramenta.estado]}
        </p>
      </div>
      {ferramenta.estado === 'executando' && (
        <Loader2 className="text-muted-foreground size-4 shrink-0 animate-spin" aria-hidden />
      )}
      {ferramenta.estado === 'concluida' && <Check className="text-success size-4 shrink-0" aria-hidden />}
      {ferramenta.estado === 'erro' && <X className="text-destructive size-4 shrink-0" aria-hidden />}
    </div>
  )
}
