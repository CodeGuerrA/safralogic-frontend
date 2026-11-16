import { useQuery } from '@tanstack/react-query'
import { CircleAlert } from 'lucide-react'
import { obterResultadoDaSafra } from '@/api/recursos'
import type { Ciclo, ResultadoDaSafra as Resultado } from '@/api/tipos'
import { Dado } from '@/components/ResumoDaFicha'
import { EstadoErro } from '@/components/EstadoErro'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarCasas, formatarMoeda, plural } from '@/lib/formatadores'

const SEM_COLHEITA = 'Lance a colheita para calcular'
const SEM_PRECO = 'Informe o preço da saca'
const SEM_CUSTO = 'Sem custo informado nas operações'

/** Número que veio de verdade; qualquer outra coisa (null, ausente) é "sem valor". */
const valorDe = (v: unknown): number | null => (typeof v === 'number' ? v : null)

/**
 * Motivo, escrito, de um número não ter sido calculado. Sem colheita nada que
 * dependa das sacas existe; com colheita mas sem preço, falta o preço; o resto é custo.
 */
function motivoDaFalta(r: Resultado, campo: 'custo' | 'sacas' | 'receita'): string {
  if (campo === 'custo') return SEM_CUSTO
  if (valorDe(r.harvestedBags) === null) return SEM_COLHEITA
  if (campo === 'sacas') return 'Sem área para calcular'
  return valorDe(r.salePricePerBag) === null ? SEM_PRECO : SEM_CUSTO
}

function Valor({
  numero,
  formatar,
  motivo,
}: {
  readonly numero: unknown
  readonly formatar: (n: number) => string
  readonly motivo: string
}) {
  const n = valorDe(numero)
  if (n === null)
    return <span className="text-muted-foreground font-normal">{motivo}</span>
  return <>{formatar(n)}</>
}

interface ResultadoDaSafraProps {
  readonly safra: Ciclo
  /** Só em safra em andamento: a colheita se lança antes de encerrar. */
  readonly aoLancarColheita?: () => void
}

/**
 * Resultado econômico da safra escolhida, em rótulo e valor, um por linha. Número
 * sem base de cálculo diz o motivo em texto, em vez de mostrar zero ou traço mudo.
 */
export function ResultadoDaSafra({ safra, aoLancarColheita }: ResultadoDaSafraProps) {
  const resultado = useQuery({
    queryKey: ['resultado-da-safra', safra.id],
    queryFn: () => obterResultadoDaSafra(safra.id),
  })
  const r = resultado.data
  const semCusto = valorDe(r?.operationsWithoutCost) ?? 0

  return (
    <section aria-label={`Resultado da safra ${safra.name}`} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="text-secao font-semibold">Resultado: {safra.name}</h3>
        {aoLancarColheita && (
          <Button
            variant="secondary"
            size="sm"
            className="max-lg:h-11"
            onClick={aoLancarColheita}
          >
            {safra.harvestedBags == null ? 'Lançar colheita' : 'Corrigir colheita'}
          </Button>
        )}
      </div>

      {resultado.isError ? (
        <EstadoErro
          titulo="Não deu para calcular o resultado da safra"
          erro={resultado.error}
          aoTentarDeNovo={() => void resultado.refetch()}
        />
      ) : resultado.isPending || !r ? (
        <div role="status" aria-label="Carregando o resultado da safra" className="space-y-3">
          {['a', 'b', 'c', 'd'].map((k) => (
            <Skeleton key={k} className="h-5 w-full max-w-md" />
          ))}
        </div>
      ) : (
        <>
          {semCusto > 0 && (
            <p className="text-corpo text-warning-strong flex items-center gap-2 font-medium">
              <CircleAlert className="size-4 shrink-0" aria-hidden />
              {semCusto}{' '}
              {plural(
                semCusto,
                'operação sem custo informado',
                'operações sem custo informado',
              )}
            </p>
          )}
          <dl className="divide-border divide-y">
            <Dado rotulo="Custo total">
              <Valor
                numero={r.totalCost}
                formatar={formatarMoeda}
                motivo={motivoDaFalta(r, 'custo')}
              />
            </Dado>
            <Dado rotulo="Custo por hectare">
              <Valor
                numero={r.costPerHectare}
                formatar={(n) => `${formatarMoeda(n)}/ha`}
                motivo={motivoDaFalta(r, 'custo')}
              />
            </Dado>
            <Dado rotulo="Produtividade">
              <Valor
                numero={r.productivityBagsPerHectare}
                formatar={(n) => `${formatarCasas(n, 2)} sc/ha`}
                motivo={motivoDaFalta(r, 'sacas')}
              />
            </Dado>
            <Dado rotulo="Custo por saca">
              <Valor
                numero={r.costPerBag}
                formatar={formatarMoeda}
                motivo={valorDe(r.harvestedBags) === null ? SEM_COLHEITA : SEM_CUSTO}
              />
            </Dado>
            <Dado rotulo="Receita bruta">
              <Valor
                numero={r.grossRevenue}
                formatar={formatarMoeda}
                motivo={motivoDaFalta(r, 'receita')}
              />
            </Dado>
            <Dado rotulo="Lucro operacional">
              <Valor
                numero={r.operationalProfit}
                formatar={formatarMoeda}
                motivo={motivoDaFalta(r, 'receita')}
              />
            </Dado>
            <Dado rotulo="Lucratividade">
              <Valor
                numero={r.profitabilityPercent}
                formatar={(n) => `${formatarCasas(n, 2)}%`}
                motivo={motivoDaFalta(r, 'receita')}
              />
            </Dado>
            <Dado rotulo="Ponto de equilíbrio">
              <Valor
                numero={r.breakEvenBagsPerHectare}
                formatar={(n) => `${formatarCasas(n, 2)} sc/ha`}
                motivo={valorDe(r.salePricePerBag) === null ? SEM_PRECO : SEM_CUSTO}
              />
            </Dado>
          </dl>
          <p className="text-meta text-muted-foreground">
            Conta pela Embrapa (Circular Técnica 102)
          </p>
        </>
      )}
    </section>
  )
}
