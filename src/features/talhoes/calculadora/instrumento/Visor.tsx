import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { TriangleAlert } from 'lucide-react'
import { formatarDecimal } from '@/lib/formatadores'

export interface LeituraVisor {
  readonly rotulo: string
  /** Como o backend devolve: a escala do número faz parte da recomendação. */
  readonly valor: string | number | null | undefined
  readonly unidade?: string
  /** O que o número significa ("adequado, faixa 2 a 5") ou por que não há número. */
  readonly nota?: string
}

interface VisorProps {
  readonly metodo: string
  readonly principal: LeituraVisor | null
  readonly secundarias: readonly LeituraVisor[]
  /** Campos que faltam para calcular, em linguagem do laudo. */
  readonly pendencias: readonly string[]
  /** Campos preenchidos com valor que não serve (fora do limite, mal digitado). */
  readonly corrigir: readonly string[]
  /** Avisos do backend que mudam a leitura da recomendação. */
  readonly avisos: readonly string[]
  /** Há um cálculo novo a caminho: o número atual está velho. */
  readonly desatualizado: boolean
  readonly erro: string | null
}

/** Curva assinatura do instrumento (Corporate): decisiva, sem rebote. */
const CURVA = [0.2, 0, 0, 1] as const

function numero(valor: LeituraVisor['valor']): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const convertido = Number(valor)
  return Number.isNaN(convertido) ? null : convertido
}

function casasDecimais(valor: LeituraVisor['valor']): number {
  return String(valor ?? '').split('.')[1]?.length ?? 0
}

interface Variacao {
  texto: string
  subiu: boolean
}

/**
 * Chip de variação: quanto o número principal mudou desde o último cálculo.
 * Some sozinho depois de 1,5 s; é a resposta ao que o agrônomo acabou de mexer.
 */
function useVariacao(valor: LeituraVisor['valor']) {
  const anterior = useRef<number | null>(null)
  const [variacao, setVariacao] = useState<Variacao | null>(null)

  useEffect(() => {
    const atual = numero(valor)
    const antes = anterior.current
    anterior.current = atual
    if (atual === null || antes === null || atual === antes) return
    const casas = casasDecimais(valor)
    const diferenca = atual - antes
    const texto = `${diferenca > 0 ? '+' : '−'}${formatarDecimal(Math.abs(diferenca).toFixed(casas))}`
    setVariacao({ texto, subiu: diferenca > 0 })
    const temporizador = setTimeout(() => setVariacao(null), 1500)
    return () => clearTimeout(temporizador)
  }, [valor])

  return variacao
}

/** Desliza 4 px na direção da mudança; sem movimento, troca no lugar. */
function deslocamentoDaTroca(semMovimento: boolean | null, variacao: Variacao | null) {
  if (semMovimento) return 0
  return variacao?.subiu === false ? -4 : 4
}

/** O que o leitor de tela ouve: rótulo, valor, unidade e a nota, numa frase só. */
function fraseParaLeitor(leitura: LeituraVisor) {
  const unidade = leitura.unidade ? ` ${leitura.unidade}` : ''
  const nota = leitura.nota ? `. ${leitura.nota}` : ''
  return `${leitura.rotulo}: ${formatarDecimal(leitura.valor)}${unidade}${nota}`
}

interface LeituraPrincipalProps {
  readonly principal: LeituraVisor
  readonly desatualizado: boolean
  readonly deslocamento: number
  readonly variacao: Variacao | null
  readonly semMovimento: boolean | null
}

function LeituraPrincipal({
  principal,
  desatualizado,
  deslocamento,
  variacao,
  semMovimento,
}: LeituraPrincipalProps) {
  return (
    <div className="mt-3">
      <p className="text-visor-muted text-sm">{principal.rotulo}</p>
      {/*
       * O leitor de tela ouve só esta frase, com o valor atual e a unidade. Os
       * números animados abaixo ficam ocultos para ele: na troca, o que sai e
       * o que entra coexistem por ~120 ms e seriam lidos juntos.
       */}
      <span aria-live="polite" className="sr-only">
        {fraseParaLeitor(principal)}
      </span>
      <div className="mt-1 flex items-baseline gap-2" aria-hidden>
        <span
          className={`relative inline-flex text-5xl font-semibold tracking-tight tabular-nums transition-opacity duration-200 sm:text-6xl ${desatualizado ? 'opacity-60' : 'opacity-100'}`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={String(principal.valor)}
              initial={{ opacity: 0, y: deslocamento }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.18, ease: CURVA },
              }}
              exit={{
                opacity: 0,
                y: -deslocamento,
                transition: { duration: 0.12, ease: 'easeIn' },
              }}
            >
              {formatarDecimal(principal.valor)}
            </motion.span>
          </AnimatePresence>
        </span>
        {principal.unidade && (
          <span data-principal-unidade className="text-visor-muted text-lg">
            {principal.unidade}
          </span>
        )}
        <AnimatePresence>
          {variacao && (
            <motion.span
              key={variacao.texto}
              initial={{ opacity: 0, scale: semMovimento ? 1 : 0.96 }}
              animate={{
                opacity: 1,
                scale: 1,
                transition: { duration: 0.18, ease: CURVA },
              }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className="border-visor-line text-visor-accent ml-1 rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums"
            >
              {variacao.texto}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {principal.nota && (
        <p
          aria-hidden
          className="text-visor-muted mt-2 max-w-prose text-sm leading-relaxed"
        >
          {principal.nota}
        </p>
      )}
    </div>
  )
}

/** Sem número ainda: o traço e o que falta informar ou corrigir. */
function SemLeitura({
  pendencias,
  corrigir,
}: {
  readonly pendencias: readonly string[]
  readonly corrigir: readonly string[]
}) {
  return (
    <div className="mt-3">
      <p
        className="text-visor-foreground/90 text-5xl font-semibold sm:text-6xl"
        aria-hidden
      >
        —
      </p>
      {pendencias.length > 0 && (
        <p className="text-visor-muted mt-2 text-sm leading-relaxed">
          Falta informar: {pendencias.join(', ')}
        </p>
      )}
      {corrigir.length > 0 && (
        <p className="text-visor-warning mt-1 text-sm leading-relaxed">
          Corrija: {corrigir.join(', ')}
        </p>
      )}
    </div>
  )
}

/**
 * O visor do instrumento: o número que o agrônomo leva para a recomendação,
 * grande e ao vivo. É o único bloco escuro da tela, de propósito.
 *
 * O número nunca "conta" até o valor novo (odômetro atrapalha a leitura exata):
 * troca de uma vez, deslizando 4 px na direção da mudança. Enquanto o backend
 * recalcula, o número atual esmaece e uma linha fina corre no topo.
 */
export function Visor({
  metodo,
  principal,
  secundarias,
  pendencias,
  corrigir,
  avisos,
  desatualizado,
  erro,
}: VisorProps) {
  const semMovimento = useReducedMotion()
  const variacao = useVariacao(principal?.valor)
  const deslocamento = deslocamentoDaTroca(semMovimento, variacao)

  return (
    <section
      aria-label={metodo}
      aria-busy={desatualizado}
      className="bg-visor text-visor-foreground rounded-cartao relative overflow-hidden px-5 pt-5 pb-4 shadow-[0_12px_32px_-12px_rgb(11_46_34/0.55)] sm:px-7 sm:pt-6"
    >
      {desatualizado && (
        <span
          aria-hidden
          className={`bg-visor-accent absolute inset-x-0 top-0 h-0.5 ${semMovimento ? 'opacity-60' : 'origin-left animate-[visor-recalculo_1.1s_cubic-bezier(0.2,0,0,1)_infinite]'}`}
        />
      )}

      <p className="text-visor-muted text-sm font-medium">{metodo}</p>

      {erro && (
        <p role="alert" className="text-visor-warning mt-4 text-base leading-relaxed">
          {erro}
        </p>
      )}
      {!erro && principal && (
        <LeituraPrincipal
          principal={principal}
          desatualizado={desatualizado}
          deslocamento={deslocamento}
          variacao={variacao}
          semMovimento={semMovimento}
        />
      )}
      {!erro && !principal && <SemLeitura pendencias={pendencias} corrigir={corrigir} />}

      {!erro && avisos.length > 0 && (
        <div aria-live="polite">
          <ul
            aria-label="Avisos do cálculo"
            className="border-visor-line mt-4 space-y-2 border-t pt-3"
          >
            {avisos.map((aviso) => (
              <li
                key={aviso}
                className="text-visor-warning flex items-start gap-2 text-sm leading-relaxed"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{aviso}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {principal && !erro && secundarias.length > 0 && (
        <dl className="border-visor-line mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 sm:grid-cols-3">
          {secundarias.map((leitura) => (
            <div key={leitura.rotulo} className="min-w-0">
              <dt className="text-visor-muted text-xs">{leitura.rotulo}</dt>
              <dd
                className={`mt-0.5 text-lg font-medium tabular-nums transition-opacity duration-200 ${desatualizado ? 'opacity-60' : ''}`}
              >
                {leitura.valor === null || leitura.valor === undefined ? (
                  <span className="text-visor-muted text-sm font-normal">
                    não calculado
                  </span>
                ) : (
                  <>
                    {formatarDecimal(leitura.valor)}
                    {leitura.unidade && (
                      <span className="text-visor-muted ml-1 text-xs font-normal">
                        {leitura.unidade}
                      </span>
                    )}
                  </>
                )}
              </dd>
              {leitura.nota && (
                <dd className="text-visor-muted mt-0.5 text-xs leading-snug">
                  {leitura.nota}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
