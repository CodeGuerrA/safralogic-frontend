import { cn } from '@/lib/utils'

interface IndicadorDeEtapasProps {
  readonly etapas: readonly string[]
  /** Etapa atual, a partir de 1. */
  readonly atual: number
}

function estado(numero: number, atual: number) {
  if (numero < atual) return 'Concluída'
  if (numero === atual) return 'Em andamento'
  return 'A fazer'
}

/**
 * Etapas do envio: número, nome e o estado escrito. O estado nunca é só cor: a etapa atual traz
 * o texto "Em andamento" e o aria-current, e o topo diz "Etapa 2 de 3". Os nomes quebram de linha
 * em vez de sumir, para as três continuarem legíveis no celular.
 */
export function IndicadorDeEtapas({ etapas, atual }: IndicadorDeEtapasProps) {
  return (
    <nav aria-label="Etapas do envio" className="border-border border-b px-5 py-4">
      <p className="text-meta text-muted-foreground mb-3 font-medium">
        Etapa {atual} de {etapas.length}
      </p>
      <ol className="grid grid-cols-3 gap-3">
        {etapas.map((nome, indice) => {
          const numero = indice + 1
          const ehAtual = numero === atual
          return (
            <li
              key={nome}
              aria-current={ehAtual ? 'step' : undefined}
              className="flex min-w-0 flex-col gap-1.5"
            >
              <span
                aria-hidden
                className={cn(
                  'text-meta grid size-7 place-items-center rounded-full border font-semibold tabular-nums',
                  ehAtual
                    ? 'border-primary bg-primary text-primary-foreground'
                    : numero < atual
                      ? 'border-primary text-primary'
                      : 'border-input text-muted-foreground',
                )}
              >
                {numero}
              </span>
              <span
                className={cn(
                  'text-meta leading-snug font-semibold break-words',
                  ehAtual ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {nome}
              </span>
              <span className="text-meta text-muted-foreground">{estado(numero, atual)}</span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
