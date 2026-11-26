import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatarDecimal } from '@/lib/formatadores'
import { ROTULO_TOTAL_NA_AREA } from './rotulosDoResultado'

export interface LeituraVisor {
  readonly rotulo: string
  /** Como o backend devolve: a escala do número faz parte da recomendação. */
  readonly valor: string | number | null | undefined
  readonly unidade?: string
  /** O que o número significa ("adequado, faixa 2 a 5") ou por que não há número. */
  readonly nota?: string
}

/** Um dado que falta ou precisa de correção, com o campo para onde o foco vai ao tocar nele. */
export interface ItemDoResultado {
  readonly rotulo: string
  /** Id do campo na tela; nulo quando o item não tem campo próprio (some o link). */
  readonly campoId: string | null
}

interface VisorProps {
  readonly metodo: string
  readonly principal: LeituraVisor | null
  readonly secundarias: readonly LeituraVisor[]
  /** Campos que faltam para calcular, em linguagem do laudo. */
  readonly pendencias: readonly ItemDoResultado[]
  /** Quantos dados o método exige no total ("Faltam 3 de 7 teores"). */
  readonly totalExigidos: number
  /** Como chamar o que falta: "teores" nos métodos da amostra, "dados" nos que pedem mais. */
  readonly substantivo: 'teores' | 'dados'
  /** Campos preenchidos com valor que não serve (fora do limite, mal digitado). */
  readonly corrigir: readonly ItemDoResultado[]
  /** Avisos do backend que mudam a leitura da recomendação. */
  readonly avisos: readonly string[]
  /** Há um cálculo novo a caminho: o número atual está velho. */
  readonly desatualizado: boolean
  readonly erro: string | null
  /** Chama o cálculo de novo; só existe quando o erro é de rede ou do servidor. */
  readonly aoTentarDeNovo?: () => void
}

/** Entrada e troca do número: 160 ms, curva forte; a saída é cerca de 70% disso. */
const CURVA = [0.23, 1, 0.32, 1] as const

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

/** Desliza 4 px na direção da mudança; sem movimento, só a opacidade troca. */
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

/**
 * A frase só muda quando o número muda de verdade: durante o recálculo ela fica
 * como estava, para o leitor de tela não repetir o mesmo valor a cada 300 ms (M5).
 */
function useFraseAnunciada(frase: string, desatualizado: boolean) {
  const [anunciada, setAnunciada] = useState(frase)
  useEffect(() => {
    if (!desatualizado) setAnunciada(frase)
  }, [frase, desatualizado])
  return anunciada
}

/** Leva o foco ao campo que falta, para a pessoa continuar de onde parou (Zeigarnik). */
function irAoCampo(campoId: string) {
  const campo = document.getElementById(campoId)
  if (!campo) return
  campo.scrollIntoView({ block: 'center' })
  campo.focus({ preventScroll: true })
}

function ListaDeCampos({
  itens,
  rotuloDaLista,
}: {
  readonly itens: readonly ItemDoResultado[]
  readonly rotuloDaLista: string
}) {
  return (
    <ul aria-label={rotuloDaLista} className="mt-2">
      {itens.map((item) => (
        <li key={item.rotulo} className="flex items-center">
          {item.campoId ? (
            <a
              href={`#${item.campoId}`}
              onClick={(evento) => {
                evento.preventDefault()
                irAoCampo(item.campoId!)
              }}
              className="text-visor-foreground hover-fino:hover:text-visor-accent rounded-dica inline-flex min-h-11 items-center text-sm underline underline-offset-4 xl:min-h-8"
            >
              {item.rotulo}
            </a>
          ) : (
            <span className="text-visor-foreground flex min-h-11 items-center text-sm xl:min-h-8">{item.rotulo}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

interface LeituraPrincipalProps {
  readonly principal: LeituraVisor
  readonly totalNaArea: LeituraVisor | null
  readonly desatualizado: boolean
  readonly deslocamento: number
  readonly variacao: Variacao | null
}

function LeituraPrincipal({
  principal,
  totalNaArea,
  desatualizado,
  deslocamento,
  variacao,
}: LeituraPrincipalProps) {
  const anunciada = useFraseAnunciada(fraseParaLeitor(principal), desatualizado)
  return (
    <div className="mt-3">
      <p className="text-visor-muted text-sm">{principal.rotulo}</p>
      {/*
       * O leitor de tela ouve só esta frase, com o valor atual e a unidade. Os
       * números animados abaixo ficam ocultos para ele: na troca, o que sai e
       * o que entra coexistem por ~120 ms e seriam lidos juntos.
       */}
      <span aria-live="polite" className="sr-only">
        {anunciada}
      </span>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2" aria-hidden>
        <span className="relative inline-flex text-5xl leading-[1.05] font-semibold tracking-[-0.02em] tabular-nums sm:text-6xl">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={String(principal.valor)}
              initial={{
                opacity: 0,
                transform: `translateY(${deslocamento}px)`,
              }}
              animate={{
                opacity: 1,
                transform: 'translateY(0px)',
                transition: { duration: 0.16, ease: CURVA },
              }}
              exit={{
                opacity: 0,
                transform: `translateY(${-deslocamento}px)`,
                transition: { duration: 0.12, ease: 'easeIn' },
              }}
            >
              {formatarDecimal(principal.valor)}
            </motion.span>
          </AnimatePresence>
        </span>
        {principal.unidade && (
          <span data-principal-unidade className="text-visor-muted text-lg font-normal">
            {principal.unidade}
          </span>
        )}
        <AnimatePresence>
          {variacao && (
            <motion.span
              key={variacao.texto}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.16, ease: CURVA } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className="border-visor-line text-visor-accent ml-1 rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums"
            >
              {variacao.texto}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {totalNaArea && totalNaArea.valor !== null && totalNaArea.valor !== undefined && (
        <p className="text-visor-foreground mt-2 text-base tabular-nums" aria-hidden>
          {totalNaArea.rotulo}: {formatarDecimal(totalNaArea.valor)}
          {totalNaArea.unidade && ` ${totalNaArea.unidade}`}
        </p>
      )}
      {principal.nota && (
        <p
          aria-hidden
          className="text-visor-foreground mt-2 max-w-prose text-sm leading-relaxed font-medium"
        >
          {principal.nota}
        </p>
      )}
    </div>
  )
}

function textoDoQueFalta(faltam: number, total: number, substantivo: string) {
  const comeco = faltam === 1 ? 'Falta' : 'Faltam'
  return total >= faltam ? `${comeco} ${faltam} de ${total} ${substantivo}` : `${comeco} ${faltam} ${substantivo}`
}

/** Sem número ainda: o que falta, com a contagem, e o que corrigir, cada um levando ao campo. */
function SemLeitura({
  pendencias,
  totalExigidos,
  substantivo,
  corrigir,
}: Pick<VisorProps, 'pendencias' | 'totalExigidos' | 'substantivo' | 'corrigir'>) {
  return (
    <div className="mt-3">
      {pendencias.length > 0 ? (
        <>
          <p className="text-visor-foreground text-2xl leading-tight font-semibold tabular-nums">
            {textoDoQueFalta(pendencias.length, totalExigidos, substantivo)}
          </p>
          <ListaDeCampos itens={pendencias} rotuloDaLista="O que falta informar" />
        </>
      ) : (
        corrigir.length === 0 && (
          <p className="text-visor-muted text-sm leading-relaxed">Calculando…</p>
        )
      )}
      {corrigir.length > 0 && (
        <div className="mt-3">
          <p className="text-visor-warning text-sm font-medium">Corrija</p>
          <ListaDeCampos itens={corrigir} rotuloDaLista="O que corrigir" />
        </div>
      )}
    </div>
  )
}

/**
 * O resultado do cálculo: o número que o agrônomo leva para a recomendação,
 * grande e ao vivo. É o único bloco escuro da tela, de propósito.
 *
 * O número nunca "conta" até o valor novo (odômetro atrapalha a leitura exata):
 * troca de uma vez, deslizando 4 px na direção da mudança. Enquanto o backend
 * recalcula, o texto "Recalculando" aparece e uma linha fina corre no topo; o
 * número continua legível, sem opacidade.
 */
export function Visor({
  metodo,
  principal,
  secundarias,
  pendencias,
  totalExigidos,
  substantivo,
  corrigir,
  avisos,
  desatualizado,
  erro,
  aoTentarDeNovo,
}: VisorProps) {
  const semMovimento = useReducedMotion()
  const variacao = useVariacao(principal?.valor)
  const deslocamento = deslocamentoDaTroca(semMovimento, variacao)
  const totalNaArea = secundarias.find((leitura) => leitura.rotulo === ROTULO_TOTAL_NA_AREA) ?? null
  const demais = secundarias.filter((leitura) => leitura !== totalNaArea)

  return (
    <section
      aria-label={metodo}
      aria-busy={desatualizado}
      className="bg-visor text-visor-foreground rounded-cartao relative overflow-hidden px-5 pt-5 pb-5 sm:px-7 sm:pt-6"
    >
      {desatualizado && (
        <span
          aria-hidden
          className={`bg-visor-accent absolute inset-x-0 top-0 h-0.5 ${semMovimento ? '' : 'origin-left animate-[visor-recalculo_1.1s_cubic-bezier(0.2,0,0,1)_infinite]'}`}
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <p className="text-visor-muted text-sm font-medium">{metodo}</p>
        {desatualizado && principal && !erro && (
          <p className="text-visor-muted shrink-0 text-xs">Recalculando</p>
        )}
      </div>

      {erro && (
        <div role="alert" className="mt-4">
          <p className="text-visor-warning text-base leading-relaxed">{erro}</p>
          {aoTentarDeNovo && (
            <Button variant="secondary" className="mt-3" onClick={aoTentarDeNovo}>
              Tentar de novo
            </Button>
          )}
          {corrigir.length > 0 && (
            <ListaDeCampos itens={corrigir} rotuloDaLista="O que corrigir" />
          )}
        </div>
      )}
      {!erro && principal && (
        <LeituraPrincipal
          principal={principal}
          totalNaArea={totalNaArea}
          desatualizado={desatualizado}
          deslocamento={deslocamento}
          variacao={variacao}
        />
      )}
      {!erro && !principal && (
        <SemLeitura
          pendencias={pendencias}
          totalExigidos={totalExigidos}
          substantivo={substantivo}
          corrigir={corrigir}
        />
      )}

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

      {principal && !erro && demais.length > 0 && (
        <dl className="border-visor-line mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 sm:grid-cols-3 xl:grid-cols-2">
          {demais.map((leitura) => (
            <div key={leitura.rotulo} className="min-w-0">
              <dt className="text-visor-muted text-xs">{leitura.rotulo}</dt>
              <dd className="mt-0.5 text-lg font-medium tabular-nums">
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
