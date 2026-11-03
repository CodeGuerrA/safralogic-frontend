import { Mail } from 'lucide-react'
import type { Fazenda, Operacao, Produtor, Talhao } from '@/api/tipos'
import { formatarTelefone, plural } from '@/lib/formatadores'
import { estaAtrasada } from '@/features/operacoes/situacao'

interface ResumoProdutorProps {
  readonly produtor: Produtor
  readonly fazendas: readonly Fazenda[]
  readonly talhoes: readonly Talhao[]
  /** Operações dos talhões do produtor; `undefined` enquanto carrega. */
  readonly operacoes: readonly Operacao[] | undefined
}

/**
 * Faixa de resumo do produtor, na geometria da fazenda e do talhão: o tamanho
 * (área, fazendas e talhões), o que pede atenção (operações atrasadas e em que
 * fazendas) e o contato, que é o que o agrônomo mais procura nesta ficha.
 */
export function ResumoProdutor({
  produtor,
  fazendas,
  talhoes,
  operacoes,
}: ResumoProdutorProps) {
  const areaTotal = talhoes.reduce((soma, t) => soma + t.area, 0)
  const atrasadas = (operacoes ?? []).filter((o) => estaAtrasada(o))
  const fazendaDoTalhao = new Map(talhoes.map((t) => [t.id, t.farmId]))
  const fazendasAtrasadas = fazendas.filter((f) =>
    atrasadas.some((o) => fazendaDoTalhao.get(o.fieldId) === f.id),
  )

  return (
    <section
      aria-label="Resumo do produtor"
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
          {fazendas.length === 0
            ? 'Nenhuma fazenda'
            : `${fazendas.length} ${plural(fazendas.length, 'fazenda', 'fazendas')}, ${talhoes.length} ${plural(talhoes.length, 'talhão', 'talhões')}`}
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
              {fazendasAtrasadas.length === 1
                ? `na ${fazendasAtrasadas[0]!.name}`
                : `em ${fazendasAtrasadas.length} fazendas`}
            </p>
          </>
        )}
      </div>

      <div className="min-w-0 p-5">
        <p className="text-meta text-muted-foreground">Contato</p>
        <dl className="mt-1 space-y-1">
          <div>
            <dt className="sr-only">WhatsApp</dt>
            <dd className="text-corpo tabular-nums">
              {produtor.whatsapp ? (
                formatarTelefone(produtor.whatsapp)
              ) : (
                <span className="text-muted-foreground">Sem WhatsApp</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="sr-only">E-mail</dt>
            <dd className="text-corpo min-w-0">
              {produtor.email ? (
                <a
                  href={`mailto:${produtor.email}`}
                  className="text-primary hover:text-primary-hover focus-visible:ring-ring rounded-controle inline-flex max-w-full items-center gap-1.5 break-all transition-colors focus-visible:ring-2 focus-visible:outline-none max-lg:min-h-11"
                >
                  <Mail className="size-3.5 shrink-0" aria-hidden />
                  {produtor.email}
                </a>
              ) : (
                <span className="text-muted-foreground">Sem e-mail</span>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
