import { useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { METODOS, type MetodoId } from './metodos'

interface TeclasMetodoProps {
  readonly ativo: MetodoId
  /** Teclas dos métodos de calagem que o manual da região indica; vazia fora das regiões. */
  readonly sugeridos: readonly MetodoId[]
  readonly aoEscolher: (metodo: MetodoId) => void
}

/** Setas andam em círculo; Home e End vão às pontas. Outra tecla não move. */
function destinoDaTecla(tecla: string, indice: number, ultimo: number) {
  switch (tecla) {
    case 'ArrowRight':
      return (indice + 1) % (ultimo + 1)
    case 'ArrowLeft':
      return (indice - 1 + ultimo + 1) % (ultimo + 1)
    case 'Home':
      return 0
    case 'End':
      return ultimo
    default:
      return null
  }
}

/**
 * As teclas de função do instrumento, uma por método, com semântica de tablist
 * (setas, Home e End). A tecla do método da região diz isso em texto — nunca só
 * por cor —, e a ativa fica "afundada": o indicador desliza até ela.
 */
export function TeclasMetodo({ ativo, sugeridos, aoEscolher }: TeclasMetodoProps) {
  const semMovimento = useReducedMotion()
  const referencias = useRef<(HTMLButtonElement | null)[]>([])

  function aoTeclar(evento: React.KeyboardEvent, indice: number) {
    const ultimo = METODOS.length - 1
    const destino = destinoDaTecla(evento.key, indice, ultimo)
    if (destino === null) return
    evento.preventDefault()
    aoEscolher(METODOS[destino]!.id)
    referencias.current[destino]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label="Método de cálculo"
      className="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      {METODOS.map((metodo, indice) => {
        const selecionado = metodo.id === ativo
        const daRegiao = sugeridos.includes(metodo.id)
        return (
          <motion.button
            key={metodo.id}
            ref={(elemento) => {
              referencias.current[indice] = elemento
            }}
            type="button"
            role="tab"
            id={`tecla-${metodo.id}`}
            aria-selected={selecionado}
            aria-controls={`painel-${metodo.id}`}
            tabIndex={selecionado ? 0 : -1}
            onClick={() => aoEscolher(metodo.id)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
            whileTap={semMovimento ? undefined : { scale: 0.97 }}
            transition={{ duration: 0.12 }}
            className={`focus-visible:ring-primary/30 relative flex min-h-14 cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-[box-shadow,border-color,color] duration-150 focus-visible:ring-4 focus-visible:outline-none ${
              selecionado
                ? 'border-primary text-primary-foreground shadow-none'
                : 'border-border bg-card text-foreground hover:border-primary/40 shadow-[0_2px_0_0_var(--border)]'
            }`}
          >
            {selecionado && (
              <motion.span
                layoutId="tecla-ativa"
                aria-hidden
                transition={
                  semMovimento
                    ? { duration: 0 }
                    : { duration: 0.22, ease: [0.2, 0, 0, 1] }
                }
                className="bg-primary absolute inset-0 rounded-[11px]"
              />
            )}
            <span className="relative text-sm font-semibold">{metodo.rotulo}</span>
            <span
              className={`relative text-xs ${selecionado ? 'text-primary-foreground/85' : 'text-muted-foreground'}`}
            >
              {daRegiao ? 'método da região' : metodo.descricao}
            </span>
          </motion.button>
        )
      })}
    </div>
  )
}
