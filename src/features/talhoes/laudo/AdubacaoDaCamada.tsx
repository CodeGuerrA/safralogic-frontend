import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Info, Sprout } from 'lucide-react'
import { ApiError } from '@/api/client'
import { calcularAdubacaoCamada } from '@/api/recursos'
import type { DoseAdubacao, PedidoAdubacao } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CLASSE_SELECT } from '@/features/talhoes/calculadora/instrumento/painel'
import { lerDecimal } from '@/lib/formatadores'

interface AdubacaoDaCamadaProps {
  readonly analiseId: number
  readonly camadaId: number
}

function numero(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

/** "80 kg/ha", "10 a 20 kg/ha", "até 45 kg/ha" ou "Sem dose". */
function doseNaTela(dose: DoseAdubacao): string {
  if (dose.minimum == null || dose.maximum == null) return 'Sem dose'
  if (dose.minimum === dose.maximum) return `${numero(dose.minimum)} kg/ha`
  if (dose.minimum === 0) return `até ${numero(dose.maximum)} kg/ha`
  return `${numero(dose.minimum)} a ${numero(dose.maximum)} kg/ha`
}

/**
 * Adubação de soja ou milho da camada pelo manual da região (INT-03). A dose é do backend, a
 * partir das classes de P e K acima; aqui só se pede o que o manual precisa e o laudo não traz.
 */
export function AdubacaoDaCamada({ analiseId, camadaId }: AdubacaoDaCamadaProps) {
  const [produtividade, setProdutividade] = useState('')
  const [cultivo, setCultivo] = useState('')
  const [antecedente, setAntecedente] = useState('')
  const [erroCampo, setErroCampo] = useState<string | null>(null)
  const calculo = useMutation({
    mutationFn: (pedido: PedidoAdubacao) =>
      calcularAdubacaoCamada(analiseId, camadaId, pedido),
  })
  const tituloId = `adubacao-${camadaId}`
  const id = (campo: string) => `adubacao-${campo}-${camadaId}`
  const resultado = calculo.data

  function calcular() {
    const leitura = lerDecimal(produtividade)
    if (leitura.tipo !== 'numero' || leitura.valor <= 0) {
      setErroCampo('Informe a produtividade esperada, em t/ha.')
      return
    }
    setErroCampo(null)
    calculo.mutate({
      expectedYield: leitura.valor,
      croppingOrder: (cultivo || null) as PedidoAdubacao['croppingOrder'],
      previousCrop: (antecedente || null) as PedidoAdubacao['previousCrop'],
    })
  }

  return (
    <section aria-labelledby={tituloId} className="space-y-3">
      <div>
        <h3 id={tituloId} className="text-sm font-semibold">
          Adubação recomendada
        </h3>
        <p className="text-muted-foreground mt-0.5 text-xs">
          Soja ou milho, pela cultura do talhão e pelas classes de P e K desta camada.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={id('produtividade')}>Produtividade esperada (t/ha)</Label>
          <Input
            id={id('produtividade')}
            inputMode="decimal"
            value={produtividade}
            invalid={!!erroCampo}
            aria-describedby={erroCampo ? id('erro') : undefined}
            onChange={(e) => setProdutividade(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id('cultivo')}>Cultivo depois da análise</Label>
          <select
            id={id('cultivo')}
            value={cultivo}
            onChange={(e) => setCultivo(e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">1º cultivo</option>
            <option value="SECOND">2º cultivo</option>
          </select>
          <p className="text-muted-foreground text-xs">Só o manual do RS e de SC usa.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id('antecedente')}>Cultura antecedente (milho)</Label>
          <select
            id={id('antecedente')}
            value={antecedente}
            onChange={(e) => setAntecedente(e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Não informada</option>
            <option value="LEGUME">Leguminosa (soja, feijão)</option>
            <option value="MIXED_OR_FALLOW">Consorciação ou pousio</option>
            <option value="GRASS">Gramínea (milho, aveia, trigo)</option>
          </select>
        </div>
      </div>
      {erroCampo && (
        <p id={id('erro')} role="alert" className="text-destructive-strong text-sm">
          {erroCampo}
        </p>
      )}
      {calculo.isError && (
        <p role="alert" className="text-destructive-strong text-sm">
          {calculo.error instanceof ApiError
            ? calculo.error.message
            : 'Não foi possível calcular a adubação. Verifique a conexão e tente de novo.'}
        </p>
      )}
      <Button
        size="sm"
        variant="secondary"
        loading={calculo.isPending}
        onClick={calcular}
      >
        <Sprout aria-hidden />
        Calcular adubação
      </Button>

      {resultado && (
        <div className="space-y-3">
          {resultado.manual && (
            <p className="text-xs">
              {resultado.cropLabel ? `${resultado.cropLabel}, pelo manual: ` : 'Manual: '}
              <cite>{resultado.manual}</cite>
            </p>
          )}
          <ul className="divide-border divide-y">
            {resultado.doses.map((dose, indice) => (
              <li
                key={`${dose.nutrient}-${dose.stage}-${indice}`}
                aria-label={`${dose.nutrientLabel}, ${dose.stage}`}
                className="grid gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{dose.nutrientLabel}</p>
                  <p className="text-muted-foreground text-xs">{dose.stage}</p>
                </div>
                <p
                  className={`text-sm tabular-nums sm:text-right ${dose.minimum == null ? 'text-muted-foreground' : 'font-semibold'}`}
                >
                  {doseNaTela(dose)}
                </p>
                <p className="text-muted-foreground text-xs sm:col-span-2">
                  {dose.reason ?? [dose.note, dose.source].filter(Boolean).join(' ')}
                </p>
              </li>
            ))}
          </ul>
          {resultado.assumptions.length > 0 && (
            <div className="bg-muted/50 rounded-lg px-3 py-2.5">
              <p
                id={id('premissas')}
                className="flex items-center gap-1.5 text-xs font-medium"
              >
                <Info className="size-3.5 shrink-0" aria-hidden />O que foi assumido
              </p>
              <ul
                aria-labelledby={id('premissas')}
                className="text-muted-foreground mt-1 list-disc space-y-0.5 pl-5 text-xs"
              >
                {resultado.assumptions.map((premissa) => (
                  <li key={premissa}>{premissa}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
