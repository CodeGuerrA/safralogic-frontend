import { Fragment } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Operacao, Talhao } from '@/api/tipos'
import { diasEntre } from '@/lib/datas'
import { formatarData, plural } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { useMoldura } from '@/components/ui/moldura'
import { APARENCIA_OPERACAO } from './aparencia'

interface AgendaOperacoesProps {
  readonly operacoes: readonly Operacao[]
  readonly talhaoPorId: Map<number, Talhao>
  readonly hoje: string
  readonly aoAbrir: (operacao: Operacao) => void
  /** "Próximos 7 dias": um cabeçalho por dia, e a hora à esquerda. */
  readonly agruparPorDia?: boolean
}

/** "Terça, 6 de outubro": o dia como o agrônomo fala. */
function rotuloDoDia(iso: string) {
  const [ano, mes, dia] = iso.split('-').map(Number)
  const texto = new Date(ano!, mes! - 1, dia!)
    .toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace('-feira', '')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function SeloPrazo({
  operacao,
  hoje,
}: {
  readonly operacao: Operacao
  readonly hoje: string
}) {
  const dias = diasEntre(operacao.date, hoje)
  if (dias < 0) return null
  const atrasada = dias > 0
  return (
    <span
      className={cn(
        'text-meta rounded-selo inline-flex shrink-0 items-center gap-1.5 px-2.5 py-0.5 font-medium',
        atrasada
          ? 'bg-destructive-subtle text-destructive-strong'
          : 'bg-warning-subtle text-warning-strong',
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {atrasada ? `Atrasada há ${dias} ${plural(dias, 'dia', 'dias')}` : 'Hoje'}
    </span>
  )
}

function Linha({
  operacao,
  talhao,
  hoje,
  aoAbrir,
  comPrazo,
}: {
  readonly operacao: Operacao
  readonly talhao: Talhao | undefined
  readonly hoje: string
  readonly aoAbrir: (operacao: Operacao) => void
  readonly comPrazo: boolean
}) {
  const { rotulo, classeFundo } = APARENCIA_OPERACAO[operacao.type]
  // Atrasada mostra o dia em que deveria ter sido; as outras, a hora.
  const quando =
    operacao.date < hoje ? formatarData(operacao.date).slice(0, 5) : operacao.hora
  return (
    <button
      type="button"
      onClick={() => aoAbrir(operacao)}
      className="hover:bg-muted/50 focus-visible:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-offset-(--ring-inset)"
    >
      <span className="text-meta text-muted-foreground w-11 shrink-0 tabular-nums">
        {quando}
      </span>
      <span className={cn('size-2.5 shrink-0 rounded-full', classeFundo)} aria-hidden />
      {/* No celular o selo desce para baixo do talhão: ao lado, ele espremia o nome. */}
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <span className="min-w-0 max-sm:w-full">
          <span className="text-corpo block truncate font-medium">{rotulo}</span>
          <span className="text-meta text-muted-foreground block truncate">
            {talhao?.name ?? 'Talhão não encontrado'}
          </span>
        </span>
        {comPrazo && <SeloPrazo operacao={operacao} hoje={hoje} />}
      </span>
      <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
    </button>
  )
}

/**
 * Agenda de operações do painel, como no protótipo: o que fazer hoje (com as
 * atrasadas) e os próximos dias agrupados. Cada linha abre o detalhe da operação.
 */
export function AgendaOperacoes({
  operacoes,
  talhaoPorId,
  hoje,
  aoAbrir,
  agruparPorDia = false,
}: AgendaOperacoesProps) {
  // Dentro da superfície do agendamento, a lista não desenha moldura (sem cartão no cartão).
  const moldura = useMoldura()
  return (
    <ul className={cn(moldura, 'divide-border divide-y overflow-hidden')}>
      {operacoes.map((op, i) => {
        const novoDia = agruparPorDia && op.date !== operacoes[i - 1]?.date
        return (
          <Fragment key={op.id}>
            {novoDia && (
              <li className="bg-muted/50 text-meta text-muted-foreground px-4 py-1.5 font-medium">
                {rotuloDoDia(op.date)}
              </li>
            )}
            <li>
              <Linha
                operacao={op}
                talhao={talhaoPorId.get(op.fieldId)}
                hoje={hoje}
                aoAbrir={aoAbrir}
                comPrazo={!agruparPorDia}
              />
            </li>
          </Fragment>
        )
      })}
    </ul>
  )
}
