import { Link } from 'react-router-dom'
import { Check, Save, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** O que o botão precisa saber; o painel do método monta e o resultado repassa. */
export interface EstadoDoSalvar {
  readonly podeSalvar: boolean
  readonly salvando: boolean
  /** O cenário na tela é exatamente o que foi salvo. */
  readonly salvo: boolean
  readonly erro: string | null
  readonly aoSalvar: () => void
  /** Página do histórico, oferecida depois de salvar. */
  readonly linkHistorico?: string
}

interface SalvarNoHistoricoProps extends EstadoDoSalvar {
  /** Só o botão, sem a frase de apoio nem o erro (a barra fixa do celular). */
  readonly compacto?: boolean
  readonly className?: string
}

function rotuloSalvar(salvando: boolean, compacto: boolean) {
  if (compacto) return salvando ? 'Salvando...' : 'Salvar'
  return salvando ? 'Salvando...' : 'Salvar no histórico'
}

/** Cross-fade de 150 ms entre os rótulos, empilhados numa célula só: a largura não pula. */
const TROCA_DE_ROTULO =
  'col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-opacity duration-(--duracao-fecha) ease-out'

/**
 * Ação primária do resultado, o único botão verde cheio da tela. Só grava o cenário
 * que está na tela — com o número atualizado, nunca durante um recálculo —, e o
 * backend recalcula a partir da entrada: o que vai para o histórico é o que o
 * agrônomo leu.
 */
export function SalvarNoHistorico({
  podeSalvar,
  salvando,
  salvo,
  erro,
  aoSalvar,
  linkHistorico,
  compacto = false,
  className,
}: SalvarNoHistoricoProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <Button
        type="button"
        className="w-full whitespace-nowrap"
        // Na barra do celular o rótulo é curto (cabe numa linha, com 44 px de alvo); o nome completo fica para o leitor de tela.
        aria-label={compacto ? (salvo ? 'Salvo no histórico' : 'Salvar no histórico') : undefined}
        onClick={aoSalvar}
        disabled={!podeSalvar}
        loading={salvando}
      >
        <span className="grid">
          <span
            aria-hidden={salvo}
            className={cn(TROCA_DE_ROTULO, salvo ? 'opacity-0' : 'opacity-100')}
          >
            <Save aria-hidden className="size-4" />
            {rotuloSalvar(salvando, compacto)}
          </span>
          <span
            aria-hidden={!salvo}
            className={cn(TROCA_DE_ROTULO, salvo ? 'opacity-100' : 'opacity-0')}
          >
            <Check aria-hidden className="size-4" />
            {compacto ? 'Salvo' : 'Salvo no histórico'}
          </span>
        </span>
      </Button>
      {!compacto && (
        <>
          <p aria-live="polite" className="text-muted-foreground text-meta leading-relaxed">
            {salvo && (
              <>
                Este cenário está no histórico do talhão. Mude um valor para salvar outro.
                {linkHistorico && (
                  <>
                    {' '}
                    <Link
                      to={linkHistorico}
                      className="text-primary rounded-dica font-medium underline underline-offset-2"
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
              className="text-destructive-strong text-meta flex items-start gap-1.5"
            >
              <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
              <span>{erro}</span>
            </p>
          )}
        </>
      )}
    </div>
  )
}
