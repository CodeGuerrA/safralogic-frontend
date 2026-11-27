import { AnimatePresence, motion } from 'motion/react'
import { formatarDecimal } from '@/lib/formatadores'
import { useFraseAnunciada, fraseParaLeitor } from './useFraseAnunciada'
import type { Variacao } from './useVariacao'
import type { LeituraVisor } from './tiposDoVisor'

/** Entrada e troca do número: 160 ms, curva forte; a saída é cerca de 70% disso. */
const CURVA = [0.23, 1, 0.32, 1] as const

interface LeituraPrincipalProps {
  readonly principal: LeituraVisor
  readonly totalNaArea: LeituraVisor | null
  readonly desatualizado: boolean
  readonly deslocamento: number
  readonly variacao: Variacao | null
}

/** O número principal, grande e ao vivo, com o total na área e a nota que o explica. */
export function LeituraPrincipal({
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
