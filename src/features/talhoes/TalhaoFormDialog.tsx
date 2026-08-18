import { Controller } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { listarFazendas } from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { useTalhaoForm } from './useTalhaoForm'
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

interface TalhaoFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição; ausente = criação. */
  readonly talhao?: Talhao | null
  /** Trava o seletor de fazenda — usado ao abrir a partir do detalhe dela. */
  readonly fazendaFixaId?: number | null
  readonly aoSalvar: (talhao: Talhao) => void
}

export function TalhaoFormDialog({
  aberto,
  aoMudarAberto,
  talhao = null,
  fazendaFixaId = null,
  aoSalvar,
}: TalhaoFormDialogProps) {
  const fazendas = useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })

  const { register, control, errors, isSubmitting, onSubmit, erroApi } = useTalhaoForm(
    talhao,
    fazendaFixaId,
    aberto,
    (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    },
  )

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{talhao ? 'Editar talhão' : 'Novo talhão'}</DialogTitle>
          <DialogDescription>
            {talhao
              ? 'Atualize os dados do talhão.'
              : 'É no talhão que acontecem visitas, operações, análise de solo e ciclos.'}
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
          {!talhao && !fazendaFixaId && (
            <div className="space-y-2">
              <Label htmlFor="talhao-fazenda">Fazenda</Label>
              <Controller
                name="farmId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="talhao-fazenda" aria-label="Fazenda">
                      <SelectValue placeholder="Selecione a fazenda" />
                    </SelectTrigger>
                    <SelectContent>
                      {(fazendas.data ?? []).map((f) => (
                        <SelectItem key={f.id} value={String(f.id)}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.farmId && (
                <p className="text-destructive text-xs">{errors.farmId.message}</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="talhao-identification">Identificação</Label>
            <Input
              id="talhao-identification"
              placeholder="Gleba A"
              invalid={!!errors.identification}
              aria-describedby={
                errors.identification ? 'erro-talhao-identification' : undefined
              }
              {...register('identification')}
            />
            {errors.identification && (
              <p id="erro-talhao-identification" className="text-destructive text-xs">
                {errors.identification.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="talhao-area">Área (ha)</Label>
              <Input
                id="talhao-area"
                type="number"
                step="0.01"
                min="0.01"
                invalid={!!errors.area}
                aria-describedby={errors.area ? 'erro-talhao-area' : undefined}
                {...register('area', { valueAsNumber: true })}
              />
              {errors.area && (
                <p id="erro-talhao-area" className="text-destructive text-xs">
                  {errors.area.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="talhao-crop">Cultura atual</Label>
              <Input id="talhao-crop" placeholder="Soja" {...register('crop')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="talhao-soil">Tipo de solo</Label>
            <Input
              id="talhao-soil"
              placeholder="Argiloso"
              invalid={!!errors.soilType}
              aria-describedby={errors.soilType ? 'erro-talhao-soil' : undefined}
              {...register('soilType')}
            />
            {errors.soilType && (
              <p id="erro-talhao-soil" className="text-destructive text-xs">
                {errors.soilType.message}
              </p>
            )}
          </div>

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
