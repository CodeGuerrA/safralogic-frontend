import { useQuery } from '@tanstack/react-query'
import { listarOperacoes } from '@/api/recursos'
import type { Operacao, Talhao } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { hojeIso } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'

/** A pendente mais próxima a partir de hoje; atrasadas também contam (ainda não foram feitas). */
function proximaOperacao(operacoes: Operacao[]) {
  return operacoes
    .filter((o) => o.status === 'PENDING')
    .sort((a, b) => `${a.date} ${a.hora}`.localeCompare(`${b.date} ${b.hora}`))[0]
}

function quando(operacao: Operacao) {
  const hoje = hojeIso()
  if (operacao.date === hoje) return `Hoje, às ${operacao.hora}`
  if (operacao.date < hoje) return `Atrasada, era ${formatarData(operacao.date)}`
  return `${formatarData(operacao.date)}, às ${operacao.hora}`
}

/** O que falta, com o atraso escrito: "3 a fazer, 2 atrasadas" ou "Todas feitas". */
function situacaoDasPendentes(pendentes: readonly Operacao[], atrasadas: number) {
  if (pendentes.length === 0) return 'Todas feitas'
  const aFazer = `${pendentes.length} a fazer`
  if (atrasadas === 0) return aFazer
  return `${aFazer}, ${atrasadas} ${atrasadas === 1 ? 'atrasada' : 'atrasadas'}`
}

/**
 * Faixa de resumo do talhão, como no protótipo: área, próxima operação e quantas
 * operações já foram feitas. Lê a mesma consulta do painel de operações (mesma
 * chave), então não faz requisição a mais.
 */
export function ResumoTalhao({ talhao }: { readonly talhao: Talhao }) {
  const operacoes = useQuery({ queryKey: ['operacoes'], queryFn: listarOperacoes })
  const doTalhao = (operacoes.data ?? []).filter((o) => o.fieldId === talhao.id)
  const concluidas = doTalhao.filter((o) => o.status === 'COMPLETED').length
  const pendentes = doTalhao.filter((o) => o.status === 'PENDING')
  const atrasadas = pendentes.filter((o) => o.date < hojeIso()).length
  const proxima = proximaOperacao(doTalhao)
  const atrasada = proxima && proxima.date < hojeIso()
  const hoje = proxima?.date === hojeIso()

  return (
    <section
      aria-label="Resumo do talhão"
      className="bg-card border-border rounded-cartao divide-border grid border max-sm:divide-y sm:grid-cols-[1fr_1.5fr_1fr] sm:divide-x"
    >
      <div className="p-5">
        <p className="text-meta text-muted-foreground">Área</p>
        <p className="mt-1 flex items-baseline gap-1">
          <span className="text-numero font-semibold tabular-nums">
            {talhao.area.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-destaque text-muted-foreground">ha</span>
        </p>
        <p className="text-meta text-muted-foreground mt-1">{talhao.soilType}</p>
      </div>

      <div className="p-5">
        <p className="text-meta text-muted-foreground">Próxima operação</p>
        {proxima ? (
          <>
            {/* O que pede ação domina a faixa; área e progresso ficam de apoio. */}
            <p className="text-titulo mt-1 font-semibold">
              {APARENCIA_OPERACAO[proxima.type].rotulo}
            </p>
            <p
              className={cn(
                'text-meta mt-1 font-medium',
                // Cor só no que pede ação: atrasada em vermelho, hoje em alerta, futura neutra.
                atrasada
                  ? 'text-destructive-strong'
                  : hoje
                    ? 'text-warning-strong'
                    : 'text-muted-foreground',
              )}
            >
              {quando(proxima)}
            </p>
          </>
        ) : (
          <p className="text-corpo text-muted-foreground mt-1">
            {operacoes.isPending ? 'Carregando...' : 'Nenhuma agendada'}
          </p>
        )}
      </div>

      <div className="p-5">
        <p className="text-meta text-muted-foreground">Operações feitas</p>
        <p className="mt-1 flex items-baseline gap-1.5">
          <span className="text-numero font-semibold tabular-nums">{concluidas}</span>
          <span className="text-destaque text-muted-foreground">
            de {doTalhao.length}
          </span>
        </p>
        {doTalhao.length > 0 && (
          <>
            {/* Uma barra contínua, na proporção do que foi feito: um traço por operação
                virava risquinhos a partir de umas 10 operações. O número já está escrito acima. */}
            <div className="bg-input mt-3 h-2 overflow-hidden rounded-full" aria-hidden>
              <div
                className="bg-success h-full rounded-full"
                style={{ width: `${(concluidas / doTalhao.length) * 100}%` }}
              />
            </div>
            <p
              className={cn(
                'text-meta mt-2 tabular-nums',
                atrasadas > 0
                  ? 'text-destructive-strong font-medium'
                  : 'text-muted-foreground',
              )}
            >
              {situacaoDasPendentes(pendentes, atrasadas)}
            </p>
          </>
        )}
      </div>
    </section>
  )
}
