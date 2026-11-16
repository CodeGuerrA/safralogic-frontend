import { AlertCircle, AlertTriangle, CheckCircle2, CloudOff, Info, Loader2 } from 'lucide-react'
import { AtribuicaoOpenMeteo } from '@/components/AtribuicaoOpenMeteo'
import { useRiscoClimatico } from './useRiscoClimatico'

interface PainelRiscoClimaticoProps {
  readonly fieldId: number
  readonly type: string
  readonly date: string
}

const ICONE_NIVEL = { HIGH: AlertTriangle, MEDIUM: AlertCircle } as const
const COR_NIVEL = { HIGH: 'text-destructive', MEDIUM: 'text-warning' } as const

/**
 * Puramente informativo — nunca bloqueia o salvamento (o agrônomo conhece a
 * região melhor que a previsão, decisão do próprio backend). Some quando
 * tipo/talhão/data não estão todos preenchidos.
 */
function Veredito({
  carregando,
  data,
}: {
  readonly carregando: boolean
  readonly data: ReturnType<typeof useRiscoClimatico>['data']
}) {
  if (carregando && !data) {
    return (
      <p className="text-muted-foreground flex items-center gap-1.5">
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
        Consultando a previsão para esta data…
      </p>
    )
  }
  if (!data) return null

  if (data.availability !== 'AVAILABLE') {
    return (
      <p className="text-muted-foreground flex items-center gap-1.5">
        <CloudOff className="size-3.5 shrink-0" aria-hidden />
        {data.reason ?? 'Sem previsão para esta data.'}
      </p>
    )
  }

  if (data.rulesApplied === false) {
    return (
      <p className="text-muted-foreground flex items-center gap-1.5">
        <Info className="size-3.5 shrink-0" aria-hidden />
        Sem regra de clima para este tipo de operação.
      </p>
    )
  }

  if (data.safe) {
    return (
      <p className="text-success-strong flex items-center gap-1.5">
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
        Condições favoráveis para esta operação.
      </p>
    )
  }

  return (
    <>
      {data.risks.map((risco) => {
        const Icone = ICONE_NIVEL[risco.level]
        return (
          <p
            key={`${risco.level}-${risco.message}`}
            className={`flex items-center gap-1.5 ${COR_NIVEL[risco.level]}`}
          >
            <Icone className="size-3.5 shrink-0" aria-hidden />
            {risco.message}
          </p>
        )
      })}
    </>
  )
}

export function PainelRiscoClimatico({ fieldId, type, date }: PainelRiscoClimaticoProps) {
  const { data, isFetching } = useRiscoClimatico(fieldId, type, date)

  if (!type || !date) return null

  return (
    <div className="border-border bg-muted/50 space-y-1.5 rounded-lg border px-3.5 py-3 text-xs">
      {/* Só o veredito é anunciado; a atribuição fica fora da região viva para não ser relida a cada troca. */}
      <div role="status" aria-live="polite" className="space-y-1.5">
        <Veredito carregando={isFetching} data={data} />

        {data?.forecast && (
          <p className="text-muted-foreground border-border/60 border-t pt-1.5 tabular-nums">
            Vento {data.forecast.windSpeedKmh} km/h, chuva {data.forecast.precipitationMm} mm,
            umidade {data.forecast.humidityPercent}%, {data.forecast.minTemperatureCelsius}–
            {data.forecast.maxTemperatureCelsius}°C
          </p>
        )}
      </div>

      <AtribuicaoOpenMeteo className="border-border/60 border-t pt-1.5" />
    </div>
  )
}
