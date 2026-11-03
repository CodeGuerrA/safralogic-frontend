import { RotateCcw, TriangleAlert } from 'lucide-react'
import type { UnidadeDoLaudo } from '@/api/tipos'
import { Input } from '@/components/ui/input'
import { formatarDecimal } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { ROTULO_UNIDADE, descreverForaDaFaixa } from './leituraDoLaudo'
import {
  mudou,
  paraTexto,
  type CampoNaTela,
  type Rascunho,
  type ValorNaUnidade,
} from './revisao'

function comUnidade({ valor, unidade }: ValorNaUnidade, rotuloCanonica: string): string {
  if (valor === null) return 'em branco'
  const rotulo = unidade ? ROTULO_UNIDADE[unidade] : rotuloCanonica
  return rotulo ? `${formatarDecimal(valor)} ${rotulo}` : formatarDecimal(valor)
}

interface CampoDaRevisaoProps {
  readonly idPrefixo: string
  readonly campo: CampoNaTela
  readonly rascunho: Rascunho
  readonly erro?: string
  readonly aoMudar: (rascunho: Rascunho) => void
}

/**
 * Um teor da camada: o número como o laudo imprime, a unidade do laudo e, logo
 * abaixo, o que ajuda a conferir — o que a IA tinha lido (com Restaurar), o
 * valor que entra no cálculo quando a unidade é outra e o aviso de faixa.
 */
export function CampoDaRevisao({
  idPrefixo,
  campo,
  rascunho,
  erro,
  aoMudar,
}: CampoDaRevisaoProps) {
  const { descricao, lido, equivalente, foraDaFaixa } = campo
  const id = `${idPrefixo}-${campo.campo}`
  const alterado = mudou(campo, rascunho)
  const idAjuda = `${id}-ajuda`

  return (
    <li className="grid gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start">
      <label htmlFor={id} className="pt-2.5 text-sm">
        <span className="font-medium">{descricao.rotulo}</span>{' '}
        <span className="text-muted-foreground">({descricao.sigla})</span>
      </label>

      <div className="min-w-0 space-y-1.5">
        <div className="flex max-w-xs items-stretch gap-2">
          <Input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off" // design-ok: valor de laudo; o navegador sugeriria números de outros laudos
            value={rascunho.texto}
            onChange={(e) => aoMudar({ ...rascunho, texto: e.target.value })}
            placeholder="Não consta"
            invalid={!!erro}
            aria-describedby={idAjuda}
            className={cn(
              'tabular-nums',
              alterado && !erro && 'border-primary ring-primary/15 ring-4',
            )}
          />
          {descricao.unidades.length > 1 ? (
            <select
              aria-label={`Unidade de ${descricao.rotulo.toLowerCase()} no laudo`}
              value={rascunho.unidade ?? ''}
              onChange={(e) =>
                aoMudar({ ...rascunho, unidade: e.target.value as UnidadeDoLaudo })
              }
              className="border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 shrink-0 rounded-lg border px-2 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
            >
              {descricao.unidades.map((unidade) => (
                <option key={unidade} value={unidade}>
                  {ROTULO_UNIDADE[unidade]}
                </option>
              ))}
            </select>
          ) : (
            descricao.rotuloCanonica && (
              <span className="text-muted-foreground self-center text-sm">
                {descricao.rotuloCanonica}
              </span>
            )
          )}
        </div>

        <div id={idAjuda} className="space-y-1 text-xs">
          {erro && <p className="text-destructive-strong font-medium">{erro}</p>}

          {alterado && !erro && (
            <p className="text-primary font-medium">
              Alterado. Ao salvar, o sistema converte e confere de novo.
            </p>
          )}

          {!alterado && lido && (
            <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-foreground font-medium">Corrigido por você.</span>
              <span>
                A IA tinha lido{' '}
                <s className="tabular-nums">
                  {comUnidade(lido, descricao.rotuloCanonica)}
                </s>
              </span>
              <button
                type="button"
                onClick={() =>
                  aoMudar({ texto: paraTexto(lido.valor), unidade: lido.unidade })
                }
                className="text-primary hover:text-primary-hover focus-visible:ring-primary/30 inline-flex items-center gap-1 rounded font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none"
              >
                <RotateCcw className="size-3" aria-hidden />
                Voltar ao lido
              </button>
            </p>
          )}

          {!alterado && equivalente !== null && (
            <p className="text-muted-foreground tabular-nums">
              Entra no cálculo como {formatarDecimal(equivalente)}{' '}
              {descricao.rotuloCanonica}.
            </p>
          )}

          {!alterado && foraDaFaixa && (
            <p className="text-warning-strong flex items-start gap-1.5">
              <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
              <span>{descreverForaDaFaixa(foraDaFaixa)}</span>
            </p>
          )}
        </div>
      </div>
    </li>
  )
}
