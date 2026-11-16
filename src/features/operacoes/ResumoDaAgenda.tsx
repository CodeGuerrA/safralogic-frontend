import { plural } from '@/lib/formatadores'
import { cn } from '@/lib/utils'

function Indicador({
  rotulo,
  valor,
  apoio,
  alerta = false,
  destaque = false,
  className,
}: {
  readonly rotulo: string
  readonly valor: number | undefined
  readonly apoio: string
  readonly alerta?: boolean
  /** O número que responde "o que faço hoje": maior; os outros ficam densos ao lado. */
  readonly destaque?: boolean
  readonly className?: string
}) {
  return (
    <div className={cn(destaque ? 'p-5' : 'px-4 py-5', 'border-border', className)}>
      <p
        className={cn(
          'text-meta',
          alerta ? 'text-destructive-strong font-medium' : 'text-muted-foreground',
        )}
      >
        {rotulo}
      </p>
      <p
        className={cn(
          'mt-1 font-semibold tabular-nums',
          destaque ? 'text-numero' : 'text-titulo',
        )}
      >
        {valor ?? '–'}
      </p>
      <p className="text-meta text-muted-foreground mt-1">{apoio}</p>
    </div>
  )
}

interface ResumoDaAgendaProps {
  readonly carregando: boolean
  readonly paraHoje: number
  readonly proximosDias: number
  readonly atrasadas: number
  readonly pendentes: number
}

/** Os quatro números de abertura da agenda: o de hoje domina, os outros ficam densos ao lado. */
export function ResumoDaAgenda({
  carregando,
  paraHoje,
  proximosDias,
  atrasadas,
  pendentes,
}: ResumoDaAgendaProps) {
  return (
    <section
      aria-label="Resumo da agenda"
      className="bg-card border-border rounded-cartao grid grid-cols-3 border sm:grid-cols-[1.6fr_1fr_1fr_1fr]"
    >
      <Indicador
        destaque
        className="col-span-3 max-sm:border-b sm:col-span-1 sm:border-r"
        rotulo="Para hoje"
        valor={carregando ? undefined : paraHoje}
        apoio={
          atrasadas > 0
            ? `operações, ${atrasadas} ${plural(atrasadas, 'atrasada', 'atrasadas')}`
            : 'operações'
        }
      />
      <Indicador
        rotulo="Nos próximos 7 dias"
        valor={carregando ? undefined : proximosDias}
        apoio="operações"
      />
      <Indicador
        className="border-l"
        rotulo="Atrasadas"
        valor={carregando ? undefined : atrasadas}
        apoio={atrasadas > 0 ? 'precisam remarcar' : 'tudo em dia'}
        alerta={atrasadas > 0}
      />
      <Indicador
        className="border-l"
        rotulo="A fazer"
        valor={carregando ? undefined : pendentes}
        apoio="no total"
      />
    </section>
  )
}
