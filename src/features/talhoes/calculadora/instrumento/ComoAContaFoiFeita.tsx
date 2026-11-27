import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { BookOpen, ChevronDown } from 'lucide-react'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import {
  legendaDasLetras,
  origensDoPasso,
  partesDaConta,
  type OrigemDaLetra,
} from './leituraDaConta'

interface ComoAContaFoiFeitaProps {
  readonly passos: readonly PassoCalculo[]
  readonly metodo: ReferenciaMetodo | null
}

/** Rótulos dos passos cuja conta mudou desde o cálculo anterior (vazio no primeiro). */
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

/** Passo que mudou desde o último cálculo: só a cor, que esmaece em 600 ms; sem deslocamento. */
function classeDestaque(alterado: boolean, semMovimento: boolean | null) {
  if (!alterado) return ''
  if (semMovimento) return 'bg-accent -mx-2 rounded-dica px-2'
  return '-mx-2 animate-[conta-destaque_600ms_ease-out] rounded-dica px-2'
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
      <dt className="text-muted-foreground text-meta pt-px whitespace-nowrap">{rotulo}</dt>
      <dd className="text-foreground text-meta min-w-0 break-words tabular-nums">
        {children}
      </dd>
    </>
  )
}

/**
 * A conta dobrada em "Ver a conta": abre com `grid-template-rows` 0fr para 1fr em
 * 200 ms e fecha em 150 ms (a saída é mais curta). O conteúdo fechado fica `inert`:
 * some para o teclado e para o leitor de tela. Sem movimento, só a opacidade troca.
 */
function ContaDobrada({
  aberto,
  id,
  children,
}: {
  readonly aberto: boolean
  readonly id: string
  readonly children: ReactNode
}) {
  return (
    <div
      id={id}
      inert={!aberto}
      className={cn(
        '[contain:layout] grid ease-forte transition-[grid-template-rows,opacity]',
        'motion-reduce:transition-opacity motion-reduce:duration-(--duracao-fecha)',
        aberto
          ? 'grid-rows-[1fr] opacity-100 duration-(--duracao-abre)'
          : 'grid-rows-[0fr] opacity-0 duration-(--duracao-fecha)',
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

/**
 * Como a conta foi feita, lida como um recibo: cada passo com o nome à esquerda e o
 * resultado à direita, onde o olho procura o número. A fórmula do manual, os números
 * colocados nela, de onde vem cada letra, o valor exato (NBR 5891) e a fonte ficam
 * dobrados em "Ver a conta", para quem só quer conferir a dose não rolar por eles.
 *
 * Tudo vem pronto do backend; aqui só se organiza a leitura. O resultado que vale
 * fica no bloco do resultado, não se repete aqui.
 */
export function ComoAContaFoiFeita({ passos, metodo }: ComoAContaFoiFeitaProps) {
  const semMovimento = useReducedMotion()
  const alteradas = useLinhasAlteradas(passos)
  const legenda = legendaDasLetras(passos)
  const [aberto, setAberto] = useState(false)
  const idDaConta = useId()

  return (
    <section
      aria-labelledby="conta-titulo"
      className="bg-card border-border rounded-cartao border p-5"
    >
      <h2 id="conta-titulo" className="text-destaque font-semibold">
        Como a conta foi feita
      </h2>
      {metodo && <p className="text-muted-foreground text-meta mt-1">{metodo.name}</p>}

      {passos.length === 0 ? (
        <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
          Os passos da conta aparecem quando houver resultado.
        </p>
      ) : (
        <>
          <ol aria-label="Passo a passo do cálculo" className="mt-3">
            {passos.map((passo, indice) => {
              const alterado = alteradas.has(passo.label)
              const { resultado } = partesDaConta(passo.substitution)
              return (
                <li
                  key={passo.label}
                  data-alterado={alterado || undefined}
                  className={`border-border flex items-start justify-between gap-3 border-b py-2.5 last:border-b-0 ${classeDestaque(alterado, semMovimento)}`}
                >
                  <span className="sr-only">Passo {indice + 1}:</span>
                  <p className="text-foreground min-w-0 flex-1 text-sm leading-snug break-words">
                    {passo.label}
                  </p>
                  {resultado !== null && (
                    <p className="shrink-0 text-right text-sm whitespace-nowrap">
                      <strong className="text-foreground font-semibold tabular-nums">
                        {resultado}
                      </strong>
                      {passo.unit && (
                        <span className="text-muted-foreground text-meta ml-1">
                          {passo.unit}
                        </span>
                      )}
                    </p>
                  )}
                </li>
              )
            })}
          </ol>

          <Button
            variant="secondary"
            className="mt-3 w-full touch-manipulation"
            aria-expanded={aberto}
            aria-controls={idDaConta}
            onClick={() => setAberto((atual) => !atual)}
          >
            Ver a conta
            <ChevronDown
              aria-hidden
              className={cn(
                'transition-transform duration-(--duracao-abre) ease-forte motion-reduce:transition-none',
                aberto && 'rotate-180 motion-reduce:rotate-0',
              )}
            />
          </Button>

          <ContaDobrada aberto={aberto} id={idDaConta}>
            <ol aria-label="A conta de cada passo" className="mt-3">
              {passos.map((passo, indice) => {
                const { conta, resultado, exato } = partesDaConta(passo.substitution)
                const origens = origensDoPasso(passo, passos.slice(0, indice))
                return (
                  <li key={passo.label} className="border-border border-t py-3">
                    <p className="text-foreground text-sm font-medium break-words">
                      <span className="text-muted-foreground font-normal tabular-nums">
                        {indice + 1}.
                      </span>{' '}
                      {passo.label}
                    </p>
                    <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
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
                  </li>
                )
              })}
            </ol>

            {legenda.length > 0 && (
              <div className="border-border border-t pt-3">
                <h3 className="text-foreground text-sm font-medium">O que significa cada letra</h3>
                <dl className="text-meta mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
                  {legenda.map(({ simbolo, significado }) => (
                    <div key={simbolo} className="contents">
                      <dt className="text-foreground font-semibold">{simbolo}</dt>
                      <dd className="text-muted-foreground">{significado}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {metodo && (
              <div className="border-border mt-3 border-t pt-3 pb-1">
                <h3 className="text-foreground text-sm font-medium">Fonte e premissas</h3>
                <ul className="text-muted-foreground text-meta mt-2 list-disc space-y-1 pl-4 leading-relaxed">
                  {metodo.assumptions.map((premissa) => (
                    <li key={premissa}>{premissa}</li>
                  ))}
                </ul>
                <p className="text-muted-foreground text-meta mt-2 leading-relaxed">
                  <span className="text-foreground font-medium">Fonte: </span>
                  {metodo.source}
                </p>
                <p className="text-muted-foreground text-meta mt-2 leading-relaxed">
                  Contas em precisão plena; o arredondamento segue a ABNT NBR 5891 (empate
                  vai para o algarismo par) e aparece em “Valor exato”.
                </p>
              </div>
            )}
          </ContaDobrada>
        </>
      )}
    </section>
  )
}
