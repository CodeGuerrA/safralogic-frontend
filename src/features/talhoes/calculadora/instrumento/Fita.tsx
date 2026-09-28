import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { BookOpen, ReceiptText } from 'lucide-react'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'

interface FitaProps {
  readonly passos: readonly PassoCalculo[]
  readonly metodo: ReferenciaMetodo | null
  readonly desatualizado: boolean
  /** Ação no pé da fita (salvar no histórico). */
  readonly acao?: ReactNode
}

/** Cascata da impressão: 30 ms por linha, com teto para caber em 200 ms. */
const CASCATA_S = 0.03
const CASCATA_MAX_LINHAS = 6

/**
 * Separa a conta do resultado ("10 × 30 / 100 × 1,25" e "3,75"): o resultado é
 * o que o olho procura na fita. O backend sempre escreve " = " antes dele.
 */
function separarResultado(substituicao: string): [string, string | null] {
  const posicao = substituicao.lastIndexOf(' = ')
  if (posicao < 0) return [substituicao, null]
  return [substituicao.slice(0, posicao), substituicao.slice(posicao + 3)]
}

/** Rótulos dos passos cuja conta mudou desde a impressão anterior (vazio na primeira). */
function useLinhasAlteradas(passos: readonly PassoCalculo[]) {
  const anteriores = useRef<Map<string, string> | null>(null)
  const [alteradas, setAlteradas] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    const antes = anteriores.current
    if (antes) {
      setAlteradas(
        new Set(
          passos.filter((p) => antes.get(p.label) !== p.substitution).map((p) => p.label),
        ),
      )
    }
    anteriores.current = new Map(passos.map((p) => [p.label, p.substitution]))
  }, [passos])

  return alteradas
}

/**
 * A fita de cálculo: o passo a passo impresso, com a fórmula, os números do laudo
 * substituídos e a fonte de cada linha — o que o agrônomo precisa para refazer a
 * conta e assinar a recomendação. Tudo vem pronto do backend; aqui só se imprime.
 *
 * Papel branco com borda picotada e linhas tracejadas. Quando o cálculo muda, só
 * as linhas alteradas saem de novo da "impressora" e ganham um fundo que esmaece;
 * as iguais ficam paradas.
 */
export function Fita({ passos, metodo, desatualizado, acao }: FitaProps) {
  const semMovimento = useReducedMotion()
  const alteradas = useLinhasAlteradas(passos)

  return (
    <section aria-labelledby="fita-titulo" className="relative">
      <div
        aria-hidden
        className="h-2 bg-[radial-gradient(circle_at_6px_0,transparent_4px,var(--fita)_4.5px)] bg-[length:12px_8px] bg-repeat-x"
      />
      <div className="bg-fita border-fita-borda rounded-b-2xl border border-t-0 px-5 pt-3 pb-5 shadow-[0_8px_24px_-16px_rgb(15_23_42/0.35)]">
        <header className="flex items-start gap-2.5">
          <ReceiptText className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="min-w-0">
            <h2 id="fita-titulo" className="text-foreground text-base font-semibold">
              Fita de cálculo
            </h2>
            {metodo && (
              <p className="text-muted-foreground text-xs leading-relaxed">
                {metodo.name}
              </p>
            )}
          </div>
        </header>

        {passos.length === 0 ? (
          <p className="text-muted-foreground mt-6 mb-2 text-sm leading-relaxed">
            A fita imprime cada passo da conta, com os números do laudo e o manual de cada
            linha, assim que houver dados suficientes para calcular.
          </p>
        ) : (
          <ol
            aria-label="Passo a passo do cálculo"
            className={`mt-4 transition-opacity duration-200 ${desatualizado ? 'opacity-70' : ''}`}
          >
            {passos.map((passo, indice) => {
              const alterado = alteradas.has(passo.label)
              const [conta, resultado] = separarResultado(passo.substitution)
              return (
                <motion.li
                  key={alterado ? `${passo.label}|${passo.substitution}` : passo.label}
                  data-alterado={alterado || undefined}
                  initial={semMovimento ? false : { opacity: 0, y: 8 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: 0.22,
                      ease: [0.2, 0, 0, 1],
                      delay: Math.min(indice, CASCATA_MAX_LINHAS) * CASCATA_S,
                    },
                  }}
                  className={`border-fita-borda grid grid-cols-[1.5rem_1fr] gap-x-2 border-b border-dashed py-3 last:border-b-0 ${
                    alterado
                      ? semMovimento
                        ? 'bg-accent/70 -mx-2 rounded-md px-2'
                        : '-mx-2 animate-[fita-destaque_600ms_ease-out] rounded-md px-2'
                      : ''
                  }`}
                >
                  <span className="text-muted-foreground pt-0.5 text-xs font-medium tabular-nums">
                    {indice + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-foreground text-sm font-medium">{passo.label}</p>
                    <p className="text-muted-foreground mt-0.5 font-mono text-xs break-words">
                      {passo.formula}
                    </p>
                    <p className="text-foreground mt-1.5 font-mono text-[0.9375rem] leading-snug break-words tabular-nums">
                      {conta}
                      {resultado !== null && (
                        <>
                          {' = '}
                          <strong className="font-semibold">{resultado}</strong>
                        </>
                      )}
                      {passo.unit && (
                        <span className="text-muted-foreground ml-1 font-sans text-xs">
                          {passo.unit}
                        </span>
                      )}
                    </p>
                    {passo.reference && (
                      <p className="text-muted-foreground mt-1.5 flex items-start gap-1 text-xs">
                        <BookOpen className="mt-px size-3.5 shrink-0" aria-hidden />
                        <span>{passo.reference}</span>
                      </p>
                    )}
                  </div>
                </motion.li>
              )
            })}
          </ol>
        )}

        {metodo && passos.length > 0 && (
          <details className="border-fita-borda mt-3 border-t pt-3">
            <summary className="text-foreground cursor-pointer text-sm font-medium">
              Premissas e referência completa
            </summary>
            <ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed">
              {metodo.assumptions.map((premissa) => (
                <li key={premissa}>{premissa}</li>
              ))}
            </ul>
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
              <span className="text-foreground font-medium">Fonte: </span>
              {metodo.source}
            </p>
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
              Contas em precisão plena; o arredondamento segue a ABNT NBR 5891 (empate vai
              para o algarismo par) e aparece como “exato → arredondado”.
            </p>
          </details>
        )}

        {acao && <div className="mt-4">{acao}</div>}
      </div>
    </section>
  )
}
