import { CheckCircle2, CircleDashed, TriangleAlert } from 'lucide-react'
import type { CamadaAnalise, StatusConferencia } from '@/api/tipos'
import { formatarDecimal } from '@/lib/formatadores'
import { INDICE } from './leituraDoLaudo'

const SITUACAO: Record<
  StatusConferencia,
  { rotulo: string; icone: typeof CheckCircle2; classe: string }
> = {
  OK: { rotulo: 'Confere', icone: CheckCircle2, classe: 'text-success-strong' },
  DIVERGENT: { rotulo: 'Não bate', icone: TriangleAlert, classe: 'text-warning-strong' },
  OUT_OF_RANGE: {
    rotulo: 'Fora da faixa',
    icone: TriangleAlert,
    classe: 'text-warning-strong',
  },
  NOT_POSSIBLE: {
    rotulo: 'Sem dado para conferir',
    icone: CircleDashed,
    classe: 'text-muted-foreground',
  },
}

interface ConferenciaDosIndicesProps {
  readonly camada: CamadaAnalise
  readonly desatualizada: boolean
}

/**
 * Os índices que o laboratório imprime contra os que o backend recalcula dos
 * teores gravados. É o oráculo da revisão: quando uma correção acerta a
 * leitura, a linha passa a conferir.
 */
export function ConferenciaDosIndices({
  camada,
  desatualizada,
}: ConferenciaDosIndicesProps) {
  const checks = camada.indexChecks ?? []

  return (
    <section aria-labelledby="titulo-conferencia" className="space-y-3">
      <div>
        <h3 id="titulo-conferencia" className="text-sm font-semibold">
          Conferência com o que o laudo imprime
        </h3>
        <p className="text-muted-foreground mt-0.5 text-xs">
          {desatualizada
            ? 'Mostra os valores salvos. Salve para conferir de novo com o que você alterou.'
            : 'O sistema recalcula cada índice com os teores acima e compara com o impresso.'}
        </p>
      </div>

      {checks.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Este laudo não imprime SB, T, V% nem m%, então a leitura não tem como ser
          conferida por eles. Confira os teores direto no PDF.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-border border-b text-left text-xs">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Índice
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  No laudo
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Recalculado
                </th>
                <th scope="col" className="py-2 font-medium">
                  Situação
                </th>
              </tr>
            </thead>
            <tbody>
              {checks.map((check) => {
                const indice = INDICE[check.index]
                const situacao = SITUACAO[check.status]
                const Icone = situacao.icone
                return (
                  <tr key={check.index} className="border-border border-b last:border-0">
                    <th scope="row" className="py-2.5 pr-3 text-left font-medium">
                      {indice.sigla}
                    </th>
                    <td className="py-2.5 pr-3 text-right tabular-nums">
                      {check.declared == null
                        ? 'não imprime'
                        : `${formatarDecimal(check.declared)}${indice.unidade}`}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">
                      {check.calculated == null
                        ? '—'
                        : `${formatarDecimal(check.calculated)}${indice.unidade}`}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex items-start gap-1.5 ${situacao.classe}`}
                      >
                        <Icone className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                        <span>
                          {situacao.rotulo}
                          {check.status === 'DIVERGENT' && (
                            <span className="text-muted-foreground block text-xs">
                              {check.divergencePct != null &&
                                `Diferença de ${formatarDecimal(check.divergencePct)}%. `}
                              {indice.releia}
                            </span>
                          )}
                        </span>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
