import { useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import type { PassoCalculo, ReferenciaMetodo } from '@/api/tipos'
import { formatarDecimal } from '@/lib/formatadores'
import { Fita } from './Fita'
import { TeclasMetodo } from './TeclasMetodo'
import { Visor, type LeituraVisor } from './Visor'
import { METODOS, type MetodoId } from './metodos'

/** O que o painel do método ativo entrega ao instrumento a cada cálculo. */
export interface LeituraMetodo {
  readonly principal: LeituraVisor | null
  readonly secundarias: readonly LeituraVisor[]
  readonly pendencias: readonly string[]
  readonly corrigir: readonly string[]
  readonly avisos: readonly string[]
  readonly desatualizado: boolean
  readonly erro: string | null
  readonly passos: readonly PassoCalculo[]
  readonly metodo: ReferenciaMetodo | null
  readonly acao?: ReactNode
}

const LEITURA_VAZIA: LeituraMetodo = {
  principal: null,
  secundarias: [],
  pendencias: [],
  corrigir: [],
  avisos: [],
  desatualizado: false,
  erro: null,
  passos: [],
  metodo: null,
}

interface InstrumentoProps {
  /** Teclas dos métodos de calagem da região, o padrão primeiro; a calculadora abre nele. */
  readonly metodosDaRegiao: readonly MetodoId[]
  /** Entrada comum a todos os métodos (o laudo extraído), fixa ao trocar de tecla. */
  readonly laudo?: ReactNode
  /** Painel de entradas de cada método; devolve a leitura para o visor e a fita. */
  readonly renderPainel: (
    metodo: MetodoId,
    aoLer: (leitura: LeituraMetodo) => void,
  ) => ReactNode
}

/** Curva assinatura do instrumento (Corporate): decisiva, sem rebote. */
const CURVA = [0.2, 0, 0, 1] as const

/**
 * O instrumento: visor e teclas no alto, o laudo e o painel de entradas do método
 * ativo abaixo, e a fita ao lado (sem ficar fixa: ela é longa e o pé dela, com o
 * resultado e o salvar, precisa ser alcançável). No celular tudo
 * empilha, a fita vem depois das entradas, e quando o visor sai da tela o número
 * principal sobe numa barra fixa no rodapé — quem digita o PRNT lá embaixo vê a
 * dose mudar sem rolar de volta.
 */
export function Instrumento({ metodosDaRegiao, laudo, renderPainel }: InstrumentoProps) {
  const [ativo, setAtivo] = useState<MetodoId>(metodosDaRegiao[0] ?? 'indices')
  const [leitura, setLeitura] = useState<LeituraMetodo>(LEITURA_VAZIA)
  const nomeDoMetodo = METODOS.find((m) => m.id === ativo)!
  const semMovimento = useReducedMotion()
  const refVisor = useRef<HTMLDivElement>(null)
  const visorNaTela = useInView(refVisor)
  const principal = leitura.principal
  const unidadePrincipal = principal?.unidade ? ` ${principal.unidade}` : ''
  const mostrarBarra = !visorNaTela && principal !== null && !leitura.erro

  function escolher(metodo: MetodoId) {
    setAtivo(metodo)
    setLeitura(LEITURA_VAZIA)
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7 xl:col-span-8">
        <div ref={refVisor} className="scroll-mt-4">
          <Visor
            metodo={
              leitura.metodo?.name ?? `${nomeDoMetodo.rotulo}: ${nomeDoMetodo.descricao}`
            }
            principal={principal}
            secundarias={leitura.secundarias}
            pendencias={leitura.pendencias}
            corrigir={leitura.corrigir}
            avisos={leitura.avisos}
            desatualizado={leitura.desatualizado}
            erro={leitura.erro}
          />
        </div>
        <TeclasMetodo ativo={ativo} sugeridos={metodosDaRegiao} aoEscolher={escolher} />
        {/* Laudo e campos do método numa superfície só, separados por filete. */}
        <div className="bg-card border-border rounded-cartao divide-border divide-y border">
          {laudo && <div className="p-5 empty:hidden sm:p-6">{laudo}</div>}
          <div
            role="tabpanel"
            id={`painel-${ativo}`}
            aria-labelledby={`tecla-${ativo}`}
            className="p-5 sm:p-6"
          >
            {renderPainel(ativo, setLeitura)}
          </div>
        </div>
      </div>
      <div className="lg:col-span-5 xl:col-span-4">
        <Fita
          passos={leitura.passos}
          metodo={leitura.metodo}
          desatualizado={leitura.desatualizado}
          total={leitura.principal}
          acao={leitura.acao}
        />
      </div>

      <AnimatePresence>
        {mostrarBarra && (
          <motion.button
            type="button"
            onClick={() =>
              refVisor.current?.scrollIntoView({
                behavior: semMovimento ? 'auto' : 'smooth',
                block: 'start',
              })
            }
            aria-label={`${principal.rotulo}: ${formatarDecimal(principal.valor)}${unidadePrincipal}. Voltar ao visor`}
            initial={{ opacity: 0, y: semMovimento ? 0 : 24 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: CURVA } }}
            exit={{
              opacity: 0,
              y: semMovimento ? 0 : 24,
              transition: { duration: 0.15, ease: 'easeIn' },
            }}
            className="bg-visor text-visor-foreground focus-visible:ring-primary/40 fixed right-[5.5rem] bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-30 flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left shadow-[0_12px_32px_-8px_rgb(11_46_34/0.6)] focus-visible:ring-4 focus-visible:outline-none sm:right-[6.25rem] sm:bottom-7 sm:left-7 lg:hidden"
          >
            <span className="text-visor-muted text-sm">{principal.rotulo}</span>
            <span
              className={`text-2xl font-semibold tabular-nums transition-opacity duration-200 ${leitura.desatualizado ? 'opacity-60' : ''}`}
            >
              {formatarDecimal(principal.valor)}
              {principal.unidade && (
                <span className="text-visor-muted ml-1 text-sm font-normal">
                  {principal.unidade}
                </span>
              )}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
