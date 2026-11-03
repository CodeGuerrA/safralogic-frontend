import type { Operacao, Talhao } from '@/api/tipos'
import { cn } from '@/lib/utils'
import { plural } from '@/lib/formatadores'
import { estaAtrasada, pendentesNosProximosDias } from '@/features/operacoes/situacao'

interface ResumoFazendaProps {
  readonly talhoes: readonly Talhao[]
  /** Operações dos talhões desta fazenda; `undefined` enquanto carrega. */
  readonly operacoes: readonly Operacao[] | undefined
}

/**
 * Faixa de resumo da fazenda, na geometria da do talhão: a área, o que pede
 * atenção (operações atrasadas, com os talhões) e o que vem na semana. Com
 * atraso, a célula do meio domina e fica vermelha, com o número escrito; sem
 * atraso, ela fica quieta.
 */
export function ResumoFazenda({ talhoes, operacoes }: ResumoFazendaProps) {
  const areaTotal = talhoes.reduce((soma, t) => soma + t.area, 0)
  const atrasadas = (operacoes ?? []).filter((o) => estaAtrasada(o))
  const talhoesAtrasados = talhoes.filter((t) =>
    atrasadas.some((o) => o.fieldId === t.id),
  )
  const daSemana = pendentesNosProximosDias(operacoes ?? [])

  return (
    <section
      aria-label="Resumo da fazenda"
      className="bg-card border-border rounded-cartao divide-border grid border max-sm:divide-y sm:grid-cols-[1fr_1.5fr_1fr] sm:divide-x"
    >
      <div className="p-5">
        <p className="text-meta text-muted-foreground">Área total</p>
        <p className="mt-1 flex items-baseline gap-1">
          <span className="text-numero font-semibold tabular-nums">
            {areaTotal.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-destaque text-muted-foreground">ha</span>
        </p>
        <p className="text-meta text-muted-foreground mt-1">
          {talhoes.length === 0
            ? 'Nenhum talhão'
            : `em ${talhoes.length} ${plural(talhoes.length, 'talhão', 'talhões')}`}
        </p>
      </div>

      <div className="p-5">
        <p className="text-meta text-muted-foreground">Precisa de atenção</p>
        {operacoes === undefined ? (
          <p className="text-corpo text-muted-foreground mt-1">Carregando...</p>
        ) : atrasadas.length === 0 ? (
          <p className="text-titulo text-muted-foreground mt-1 font-semibold">
            Nada atrasado
          </p>
        ) : (
          <>
            <p className="text-titulo text-destructive-strong mt-1 font-semibold tabular-nums">
              {atrasadas.length}{' '}
              {plural(atrasadas.length, 'operação atrasada', 'operações atrasadas')}
            </p>
            <p className="text-meta text-destructive-strong mt-1 font-medium">
              {talhoesAtrasados.length === 1
                ? `no ${talhoesAtrasados[0]!.name}`
                : `em ${talhoesAtrasados.length} talhões`}
            </p>
          </>
        )}
      </div>

      <div className="p-5">
        <p className="text-meta text-muted-foreground">Nos próximos 7 dias</p>
        <p className="mt-1 flex items-baseline gap-1.5">
          <span
            className={cn(
              'text-numero font-semibold tabular-nums',
              daSemana.length === 0 && 'text-muted-foreground',
            )}
          >
            {operacoes === undefined ? '–' : daSemana.length}
          </span>
          <span className="text-destaque text-muted-foreground">
            {plural(daSemana.length, 'operação', 'operações')}
          </span>
        </p>
      </div>
    </section>
  )
}
