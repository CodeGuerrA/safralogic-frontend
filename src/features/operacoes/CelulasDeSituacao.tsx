import { AlertTriangle, CircleCheck } from 'lucide-react'
import type { Operacao } from '@/api/tipos'
import { plural } from '@/lib/formatadores'
import { hojeIso } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from './aparencia'
import { estaAtrasada, quandoAcontece } from './situacao'

/*
 * Células de situação das listas (talhões, fazendas, produtores): o mesmo
 * texto e a mesma cor em toda tela, com o atraso sempre escrito, nunca só
 * pintado. No celular a linha vira bloco sem cabeçalho, então o texto diz o
 * que é.
 */

/** "2 operações atrasadas" em vermelho, ou "Operações em dia". */
export function CelulaAtrasos({ atrasadas }: { readonly atrasadas: number }) {
  if (atrasadas === 0)
    return <span className="text-muted-foreground">Operações em dia</span>
  return (
    <span className="text-destructive-strong font-medium tabular-nums">
      {atrasadas} {plural(atrasadas, 'operação atrasada', 'operações atrasadas')}
    </span>
  )
}

/** Tipo da próxima operação e quando: vermelho se atrasada, alerta se hoje. */
export function CelulaProximaOperacao({
  operacao,
}: {
  readonly operacao: Operacao | undefined
}) {
  if (!operacao) return <span className="text-muted-foreground">Nenhuma agendada</span>
  const hoje = hojeIso()
  return (
    <span className="block">
      <span className="block">{APARENCIA_OPERACAO[operacao.type].rotulo}</span>
      <span
        className={cn(
          'text-meta block tabular-nums',
          estaAtrasada(operacao, hoje)
            ? 'text-destructive-strong font-medium'
            : operacao.date === hoje
              ? 'text-warning-strong font-medium'
              : 'text-muted-foreground',
        )}
      >
        {quandoAcontece(operacao, hoje)}
      </span>
    </span>
  )
}

/**
 * Situação de um talhão, de uma fazenda ou de um produtor: "2 atrasadas" em vermelho
 * com o triângulo, "Em dia" com o visto, ou "Sem operação" quando não há nada
 * pendente. Sempre texto e ícone, nunca só a cor.
 */
export function CelulaSituacao({
  atrasadas,
  pendentes,
}: {
  readonly atrasadas: number
  /** Operações ainda por fazer (atrasadas incluídas). */
  readonly pendentes: number
}) {
  if (atrasadas > 0) {
    return (
      <span className="text-destructive-strong inline-flex items-center gap-1.5 font-medium tabular-nums">
        <AlertTriangle className="size-4 shrink-0" aria-hidden />
        {atrasadas} {plural(atrasadas, 'atrasada', 'atrasadas')}
      </span>
    )
  }
  if (pendentes === 0) return <span className="text-muted-foreground">Sem operação</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <CircleCheck className="text-success size-4 shrink-0" aria-hidden />
      Em dia
    </span>
  )
}
