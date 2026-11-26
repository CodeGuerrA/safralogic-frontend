import { TriangleAlert } from 'lucide-react'
import { formatarDecimal } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { SalvarNoHistorico, type EstadoDoSalvar } from './SalvarNoHistorico'
import type { LeituraVisor } from './Visor'

interface BarraDoResultadoProps {
  readonly principal: LeituraVisor | null
  readonly faltam: number
  readonly totalExigidos: number
  readonly substantivo: 'teores' | 'dados'
  readonly erro: string | null
  readonly salvar: EstadoDoSalvar
  /** A barra sai de baixo quando há o que mostrar e volta pelo mesmo caminho. */
  readonly visivel: boolean
}

function resumo(
  principal: LeituraVisor | null,
  faltam: number,
  total: number,
  substantivo: string,
  erro: string | null,
) {
  if (erro) return { rotulo: 'Resultado', texto: 'Sem cálculo' }
  if (principal) {
    const unidade = principal.unidade ? ` ${principal.unidade}` : ''
    return { rotulo: principal.rotulo, texto: `${formatarDecimal(principal.valor)}${unidade}` }
  }
  const comeco = faltam === 1 ? 'Falta' : 'Faltam'
  return {
    rotulo: 'Resultado',
    texto: faltam > 0 ? `${comeco} ${faltam} de ${total} ${substantivo}` : 'Calculando…',
  }
}

/**
 * Barra fixa do celular e do tablet: o número que vale e o "Salvar no histórico" ao
 * alcance do polegar, sempre que a pessoa digita lá embaixo. Sai de baixo
 * (`translateY`, só transform, 240 ms na curva de gaveta) e volta pelo mesmo caminho;
 * respeita a área segura do aparelho. É o único elemento que flutua e tem sombra.
 */
export function BarraDoResultado({
  principal,
  faltam,
  totalExigidos,
  substantivo,
  erro,
  salvar,
  visivel,
}: BarraDoResultadoProps) {
  const { rotulo, texto } = resumo(principal, faltam, totalExigidos, substantivo, erro)
  return (
    <div
      data-visivel={visivel}
      inert={!visivel}
      role="region"
      aria-label="Resultado e salvar"
      className={cn(
        'bg-card border-border fixed inset-x-0 bottom-0 z-30 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(23_28_24/0.2)] sm:px-6',
        'transition-transform duration-(--duracao-barra) ease-gaveta',
        'motion-reduce:translate-y-0 motion-reduce:transition-opacity motion-reduce:duration-(--duracao-fecha)',
        visivel ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0',
      )}
    >
      {salvar.erro && (
        <p role="alert" className="text-destructive-strong text-meta mb-2 flex items-start gap-1.5">
          <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          <span>{salvar.erro}</span>
        </p>
      )}
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <p className="min-w-0" aria-hidden>
          <span className="text-muted-foreground text-meta block truncate">{rotulo}</span>
          <span className="text-foreground block text-xl leading-tight font-semibold tracking-[-0.02em] tabular-nums">
            {texto}
          </span>
        </p>
        <SalvarNoHistorico {...salvar} compacto className="w-44 shrink-0 sm:w-56" />
      </div>
    </div>
  )
}
