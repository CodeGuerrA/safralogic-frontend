import { useQuery } from '@tanstack/react-query'
import { listarOperacoes } from '@/api/recursos'
import type { Operacao, Talhao } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'

/** Data local em ISO (AAAA-MM-DD): a data da operação é do calendário do agrônomo, não UTC. */
function hojeIso() {
  const hoje = new Date()
  const mes = String(hoje.getMonth() + 1).padStart(2, '0')
  const dia = String(hoje.getDate()).padStart(2, '0')
  return `${hoje.getFullYear()}-${mes}-${dia}`
}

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

/**
 * Faixa de resumo do talhão, como no protótipo: área, próxima operação e quantas
 * operações já foram feitas. Lê a mesma consulta do painel de operações (mesma
 * chave), então não faz requisição a mais.
 */
export function ResumoTalhao({ talhao }: { readonly talhao: Talhao }) {
  const operacoes = useQuery({ queryKey: ['operacoes'], queryFn: listarOperacoes })
  const doTalhao = (operacoes.data ?? []).filter((o) => o.fieldId === talhao.id)
  const concluidas = doTalhao.filter((o) => o.status === 'COMPLETED').length
  const proxima = proximaOperacao(doTalhao)
  const atrasada = proxima && proxima.date < hojeIso()

  return (
    <section
      aria-label="Resumo do talhão"
      className="bg-card border-border rounded-cartao divide-border grid border max-sm:divide-y sm:grid-cols-3 sm:divide-x"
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
            <p className="text-secao mt-1 font-semibold">
              {APARENCIA_OPERACAO[proxima.type].rotulo}
            </p>
            <p
              className={cn(
                'text-meta mt-1 font-medium',
                atrasada ? 'text-destructive-strong' : 'text-warning-strong',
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
          <div className="mt-3 flex h-2 gap-1" aria-hidden>
            {/* Feitas primeiro: a barra enche da esquerda para a direita. */}
            {[...doTalhao]
              .sort(
                (a, b) =>
                  Number(b.status === 'COMPLETED') - Number(a.status === 'COMPLETED'),
              )
              .map((o) => (
                <span
                  key={o.id}
                  className={cn(
                    'flex-1 rounded-full',
                    o.status === 'COMPLETED' ? 'bg-success' : 'bg-input',
                  )}
                />
              ))}
          </div>
        )}
      </div>
    </section>
  )
}
