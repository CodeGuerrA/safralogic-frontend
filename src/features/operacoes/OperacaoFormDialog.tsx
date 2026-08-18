import { Controller } from 'react-hook-form'
import { TriangleAlert } from 'lucide-react'
import type { Operacao } from '@/api/tipos'
import { useOperacaoForm } from './useOperacaoForm'
import { APARENCIA_OPERACAO, TIPOS_OPERACAO } from './aparencia'
import { PainelRiscoClimatico } from './PainelRiscoClimatico'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface OperacaoFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição; ausente = criação. */
  readonly operacao?: Operacao | null
  readonly fieldId: number
  readonly cicloAtivoId: number | null
  readonly aoSalvar: (operacao: Operacao) => void
}

export function OperacaoFormDialog({
  aberto,
  aoMudarAberto,
  operacao = null,
  fieldId,
  cicloAtivoId,
  aoSalvar,
}: OperacaoFormDialogProps) {
  const { register, control, watch, errors, isSubmitting, onSubmit, erroApi } =
    useOperacaoForm(operacao, fieldId, cicloAtivoId, aberto, (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    })

  const tipoSelecionado = watch('type')
  const dataSelecionada = watch('date')
  const ehColheita = tipoSelecionado === 'HARVESTING'

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{operacao ? 'Editar operação' : 'Nova operação'}</DialogTitle>
          <DialogDescription>
            {operacao
              ? 'Atualize os dados da operação.'
              : 'Fica registrada como pendente — finalize depois de realizada.'}
          </DialogDescription>
        </DialogHeader>

        {erroApi && (
          <div
            role="alert"
            className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mt-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{erroApi}</span>
          </div>
        )}

        <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="operacao-tipo">Tipo</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="operacao-tipo" aria-label="Tipo">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS_OPERACAO.map((tipo) => (
                      <SelectItem key={tipo} value={tipo}>
                        {APARENCIA_OPERACAO[tipo].rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="operacao-date">Data</Label>
              <Input
                id="operacao-date"
                type="date"
                invalid={!!errors.date}
                aria-describedby={errors.date ? 'erro-operacao-date' : undefined}
                {...register('date')}
              />
              {errors.date && (
                <p id="erro-operacao-date" className="text-destructive text-xs">
                  {errors.date.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="operacao-time">Horário</Label>
              <Input
                id="operacao-time"
                type="time"
                invalid={!!errors.time}
                aria-describedby={errors.time ? 'erro-operacao-time' : undefined}
                {...register('time')}
              />
              {errors.time && (
                <p id="erro-operacao-time" className="text-destructive text-xs">
                  {errors.time.message}
                </p>
              )}
            </div>
          </div>

          <PainelRiscoClimatico fieldId={fieldId} type={tipoSelecionado} date={dataSelecionada} />

          <div className="grid grid-cols-2 gap-4">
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
                <p id="erro-operacao-area" className="text-destructive text-xs">
                  {errors.area.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="operacao-equipment">Equipamento</Label>
              <Input id="operacao-equipment" {...register('equipment')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="operacao-operator">Operador</Label>
            <Input id="operacao-operator" {...register('operator')} />
          </div>

          {ehColheita ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="operacao-crop-variety">Variedade da cultura</Label>
                  <Input id="operacao-crop-variety" {...register('cropVariety')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="operacao-yield">Estimativa (sc/ha)</Label>
                  <Input
                    id="operacao-yield"
                    type="number"
                    step="0.1"
                    {...register('estimatedYield')}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="operacao-moisture">Umidade dos grãos (%)</Label>
                  <Input
                    id="operacao-moisture"
                    type="number"
                    step="0.1"
                    {...register('grainMoisture')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="operacao-destination">Destino / Armazém</Label>
                  <Input id="operacao-destination" {...register('destination')} />
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="operacao-product">Produto</Label>
                <Input id="operacao-product" {...register('productDescription')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="operacao-dosage">Dosagem</Label>
                <Input id="operacao-dosage" {...register('dosage')} />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => aoMudarAberto(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
