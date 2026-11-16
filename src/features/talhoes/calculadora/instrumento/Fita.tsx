import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { BookOpen, ReceiptText } from 'lucide-react'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'
import { formatarDecimal, plural } from '@/lib/formatadores'
import {
  legendaDasLetras,
  origensDoPasso,
  partesDaConta,
  type OrigemDaLetra,
} from './leituraFita'
import { ComoECalculado } from './ComoECalculado'
import type { LeituraVisor } from './Visor'

interface FitaProps {
  readonly passos: readonly PassoCalculo[]
  readonly metodo: ReferenciaMetodo | null
  readonly desatualizado: boolean
  /** O número que vale, repetido no pé da fita como o total de um recibo. */
  readonly total?: LeituraVisor | null
  /** Ação no pé da fita (salvar no histórico). */
  readonly acao?: ReactNode
}

/** Cascata da impressão: 30 ms por linha, com teto para caber em 200 ms. */
const CASCATA_S = 0.03
const CASCATA_MAX_LINHAS = 6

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

const eTambem = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/** "T do passo 2, V1 do passo 3; V2 informado" ou "Ca, Mg e K informados". */
function textoDasOrigens(origens: readonly OrigemDaLetra[]): string {
  const calculadas = origens
    .filter((o) => o.passo !== null)
    .map((o) => `${o.simbolo} do passo ${o.passo}`)
  const informadas = origens.filter((o) => o.passo === null).map((o) => o.simbolo)
  const textoInformadas =
    informadas.length === 0
      ? null
      : `${eTambem.format(informadas)} ${plural(informadas.length, 'informado', 'informados')}`
  return [calculadas.join(', '), textoInformadas].filter(Boolean).join('; ')
}

/** Passo que mudou desde a última leitura: pisca, ou só fica tingido sem movimento. */
function classeDestaque(alterado: boolean, semMovimento: boolean | null) {
  if (!alterado) return ''
  if (semMovimento) return 'bg-accent/70 -mx-2 rounded-md px-2'
  return '-mx-2 animate-[fita-destaque_600ms_ease-out] rounded-md px-2'
}

/** Uma linha de detalhe do passo: rótulo curto à esquerda, conteúdo à direita. */
function Detalhe({
  rotulo,
  children,
}: {
  readonly rotulo: string
  readonly children: ReactNode
}) {
  return (
    <>
      <dt className="text-muted-foreground pt-px text-xs whitespace-nowrap">{rotulo}</dt>
      <dd className="text-foreground/85 min-w-0 text-[0.8125rem] leading-snug break-words tabular-nums">
        {children}
      </dd>
    </>
  )
}

/**
 * A fita de cálculo, lida como um recibo: cada passo tem o nome à esquerda e o
 * resultado à direita — onde o olho procura o número —, e embaixo, em linhas com
 * rótulo, a fórmula do manual, os números colocados nela, de onde vem cada letra
 * (de um passo anterior ou do que foi informado), o valor exato quando houve
 * arredondamento e o manual. No pé, o resultado que vale, como o total do recibo,
 * e a legenda das letras.
 *
 * Tudo vem pronto do backend; aqui só se organiza a leitura. Quando o cálculo
 * muda, só as linhas alteradas saem de novo da "impressora" e ganham um fundo
 * que esmaece; as iguais ficam paradas.
 */
export function Fita({ passos, metodo, desatualizado, total, acao }: FitaProps) {
  const semMovimento = useReducedMotion()
  const alteradas = useLinhasAlteradas(passos)
  const legenda = legendaDasLetras(passos)

  return (
    <section aria-labelledby="fita-titulo" className="relative">
      <div
        aria-hidden
        className="h-2 bg-[radial-gradient(circle_at_6px_0,transparent_4px,var(--fita)_4.5px)] bg-[length:12px_8px] bg-repeat-x"
      />
      <div className="bg-fita border-fita-borda rounded-b-cartao border border-t-0 px-5 pt-3 pb-5 shadow-[0_8px_24px_-16px_rgb(15_23_42/0.35)]">
        <header className="flex flex-wrap items-start gap-x-2.5 gap-y-1">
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
          <div className="ml-auto">
            <ComoECalculado />
          </div>
        </header>

        {passos.length === 0 ? (
          <>
            <p className="text-muted-foreground mt-6 mb-2 text-sm leading-relaxed">
              A conta aparece aqui, passo a passo, quando o visor tiver resultado.
            </p>
            {acao && <div className="mt-4">{acao}</div>}
          </>
        ) : (
          <>
            <p className="text-muted-foreground mt-3 text-xs leading-relaxed">
              Cada passo traz a fórmula do manual, os números colocados nela e, à direita,
              o resultado.
            </p>
            <ol
              aria-label="Passo a passo do cálculo"
              className={`mt-2 transition-opacity duration-200 ${desatualizado ? 'opacity-70' : ''}`}
            >
              {passos.map((passo, indice) => {
                const alterado = alteradas.has(passo.label)
                const { conta, resultado, exato } = partesDaConta(passo.substitution)
                const origens = origensDoPasso(passo, passos.slice(0, indice))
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
                    className={`border-fita-borda border-b border-dashed py-3.5 last:border-b-0 ${classeDestaque(alterado, semMovimento)}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        aria-hidden
                        className="bg-muted text-muted-foreground text-legenda mt-px flex size-5 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums"
                      >
                        {indice + 1}
                      </span>
                      <span className="sr-only">Passo {indice + 1}:</span>
                      <p className="text-foreground min-w-0 flex-1 text-sm leading-snug font-medium">
                        {passo.label}
                      </p>
                      {resultado !== null && (
                        <p className="shrink-0 text-right leading-none">
                          <strong className="text-foreground text-base font-semibold tabular-nums">
                            {resultado}
                          </strong>
                          {passo.unit && (
                            <span className="text-muted-foreground ml-1 text-xs">
                              {passo.unit}
                            </span>
                          )}
                        </p>
                      )}
                    </div>

                    <dl className="mt-2 ml-7 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
                      <Detalhe rotulo="Fórmula">{passo.formula}</Detalhe>
                      <Detalhe rotulo="Com os números">{conta}</Detalhe>
                      {origens.length > 0 && (
                        <Detalhe rotulo="De onde vêm">{textoDasOrigens(origens)}</Detalhe>
                      )}
                      {exato !== null && resultado !== null && (
                        <Detalhe rotulo="Valor exato">
                          {exato}, arredondado para {resultado} (NBR 5891)
                        </Detalhe>
                      )}
                      {passo.reference && (
                        <Detalhe rotulo="Manual">
                          <span className="inline-flex items-start gap-1">
                            <BookOpen
                              className="text-muted-foreground mt-0.5 size-3.5 shrink-0"
                              aria-hidden
                            />
                            {passo.reference}
                          </span>
                        </Detalhe>
                      )}
                    </dl>
                  </motion.li>
                )
              })}
            </ol>

            {total && (
              <div className="border-foreground/70 mt-1 border-t-2 border-double pt-3">
                <p className="text-muted-foreground text-xs">Resultado</p>
                <div className="mt-0.5 flex items-baseline justify-between gap-3">
                  <p className="text-foreground text-sm font-semibold">{total.rotulo}</p>
                  <p className="shrink-0 text-right">
                    <strong className="text-foreground text-xl font-semibold tabular-nums">
                      {formatarDecimal(total.valor)}
                    </strong>
                    {total.unidade && (
                      <span className="text-muted-foreground ml-1 text-sm">
                        {total.unidade}
                      </span>
                    )}
                  </p>
                </div>
                {total.nota && (
                  <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                    {total.nota}
                  </p>
                )}
              </div>
            )}

            {acao && <div className="mt-4">{acao}</div>}

            {legenda.length > 0 && (
              <details className="border-fita-borda mt-4 border-t pt-3">
                <summary className="text-foreground cursor-pointer text-sm font-medium">
                  O que significa cada letra
                </summary>
                <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
                  {legenda.map(({ simbolo, significado }) => (
                    <div key={simbolo} className="contents">
                      <dt className="text-foreground font-semibold">{simbolo}</dt>
                      <dd className="text-muted-foreground">{significado}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </>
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
              para o algarismo par) e aparece em “Valor exato”.
            </p>
          </details>
        )}
      </div>
    </section>
  )
}
