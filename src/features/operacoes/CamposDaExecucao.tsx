import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { useOperacaoForm } from './useOperacaoForm'

type FormularioDaOperacao = ReturnType<typeof useOperacaoForm>

interface CamposDaExecucaoProps {
  readonly register: FormularioDaOperacao['register']
  readonly errors: FormularioDaOperacao['errors']
  /** Colheita pede variedade, estimativa, umidade e destino; as demais, produto e dosagem. */
  readonly ehColheita: boolean
}

/** Área, equipamento, operador e o que muda com o tipo: o que foi colhido ou o que foi aplicado. */
export function CamposDaExecucao({
  register,
  errors,
  ehColheita,
}: CamposDaExecucaoProps) {
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="operacao-area">Área (ha)</Label>
          <Input
            id="operacao-area"
            type="number"
            step="0.01"
            min="0.01"
            invalid={!!errors.area}
            aria-describedby={errors.area ? 'erro-operacao-area' : undefined}
            {...register('area', { valueAsNumber: true })}
          />
          {errors.area && (
            <p
              id="erro-operacao-area"
              className="text-meta text-destructive-strong font-medium"
            >
              {errors.area.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="operacao-equipment">
            Equipamento{' '}
            <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>
          <Input id="operacao-equipment" {...register('equipment')} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="operacao-operator">
          Operador <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>
        <Input id="operacao-operator" {...register('operator')} />
      </div>

      {ehColheita ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="operacao-crop-variety">
                Variedade da cultura{' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input id="operacao-crop-variety" {...register('cropVariety')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="operacao-yield">
                Estimativa (sc/ha){' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input
                id="operacao-yield"
                type="number"
                step="0.1"
                {...register('estimatedYield')}
              />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="operacao-moisture">
                Umidade dos grãos (%){' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input
                id="operacao-moisture"
                type="number"
                step="0.1"
                {...register('grainMoisture')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="operacao-destination">
                Destino / Armazém{' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input id="operacao-destination" {...register('destination')} />
            </div>
          </div>
        </>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="operacao-product">
              Produto{' '}
              <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input id="operacao-product" {...register('productDescription')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="operacao-dosage">
              Dosagem{' '}
              <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input id="operacao-dosage" {...register('dosage')} />
          </div>
        </div>
      )}
    </>
  )
}
