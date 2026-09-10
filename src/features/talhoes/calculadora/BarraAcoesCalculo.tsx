import { Save, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface BarraAcoesCalculoProps {
  readonly calculando: boolean
  readonly podeSalvar: boolean
  readonly salvando: boolean
  readonly salvo: boolean
  readonly erro: string | null
  readonly aoSalvar: () => void
}

/**
 * Calcular e salvar são ações separadas de propósito: o agrônomo costuma
 * testar mais de um cenário (PRNT, V2) antes de decidir qual entra no
 * histórico do talhão.
 */
export function BarraAcoesCalculo({
  calculando,
  podeSalvar,
  salvando,
  salvo,
  erro,
  aoSalvar,
}: BarraAcoesCalculoProps) {
  return (
    <div className="space-y-3">
      {erro && (
        <div
          role="alert"
          className="bg-destructive-subtle text-destructive-strong ring-destructive/20 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{erro}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {salvo && (
          <span aria-live="polite" className="text-muted-foreground text-sm">
            Salvo no histórico do talhão.
          </span>
        )}
        {podeSalvar && (
          <Button type="button" variant="secondary" onClick={aoSalvar} loading={salvando}>
            <Save aria-hidden />
            {salvando ? 'Salvando...' : 'Salvar no talhão'}
          </Button>
        )}
        <Button type="submit" loading={calculando}>
          {calculando ? 'Calculando...' : 'Calcular'}
        </Button>
      </div>
    </div>
  )
}
