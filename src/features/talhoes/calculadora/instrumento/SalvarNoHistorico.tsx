import { Link } from 'react-router-dom'
import { Check, Save, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface SalvarNoHistoricoProps {
  /** Método sem gravação no histórico ainda (calagem SMP). */
  readonly indisponivel?: string
  readonly podeSalvar: boolean
  readonly salvando: boolean
  /** O cenário na tela é exatamente o que foi salvo. */
  readonly salvo: boolean
  readonly erro: string | null
  readonly aoSalvar: () => void
  /** Página do histórico, oferecida depois de salvar. */
  readonly linkHistorico?: string
}

/**
 * Ação primária da fita. Só grava o cenário que está no visor — com o número
 * atualizado, nunca durante um recálculo —, e o backend recalcula a partir da
 * entrada: o que vai para o histórico é o que o agrônomo leu.
 */
export function SalvarNoHistorico({
  indisponivel,
  podeSalvar,
  salvando,
  salvo,
  erro,
  aoSalvar,
  linkHistorico,
}: SalvarNoHistoricoProps) {
  if (indisponivel) {
    return <p className="text-muted-foreground text-xs leading-relaxed">{indisponivel}</p>
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        className="w-full"
        onClick={aoSalvar}
        disabled={!podeSalvar}
        loading={salvando}
      >
        {salvo ? <Check aria-hidden /> : <Save aria-hidden />}
        {salvando ? 'Salvando...' : salvo ? 'Salvo no histórico' : 'Salvar no histórico'}
      </Button>
      <p aria-live="polite" className="text-muted-foreground text-xs leading-relaxed">
        {salvo && (
          <>
            Este cenário está no histórico do talhão. Mude um valor para salvar outro.
            {linkHistorico && (
              <>
                {' '}
                <Link
                  to={linkHistorico}
                  className="text-primary font-medium underline underline-offset-2"
                >
                  Ver no histórico
                </Link>
              </>
            )}
          </>
        )}
      </p>
      {erro && (
        <p
          role="alert"
          className="text-destructive-strong flex items-start gap-1.5 text-xs"
        >
          <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
          <span>{erro}</span>
        </p>
      )}
    </div>
  )
}
