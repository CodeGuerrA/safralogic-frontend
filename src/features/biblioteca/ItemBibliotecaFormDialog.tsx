import { Controller } from 'react-hook-form'
import { TriangleAlert } from 'lucide-react'
import type { ItemBiblioteca } from '@/api/tipos'
import { ROTULO_TIPO_BIBLIOTECA } from '@/api/tipos'
import { useItemBibliotecaForm } from './useItemBibliotecaForm'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface ItemBibliotecaFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição; ausente = criação. */
  readonly item?: ItemBiblioteca | null
  readonly aoSalvar: (item: ItemBiblioteca) => void
}

export function ItemBibliotecaFormDialog({
  aberto,
  aoMudarAberto,
  item = null,
  aoSalvar,
}: ItemBibliotecaFormDialogProps) {
  const { register, control, errors, isSubmitting, onSubmit, erroApi } = useItemBibliotecaForm(
    item,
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
          <DialogTitle>{item ? 'Editar item' : 'Novo item'}</DialogTitle>
          <DialogDescription>
            {item
              ? 'Atualize o nome ou o tipo do item do catálogo.'
              : 'Pragas, doenças e deficiências ficam disponíveis para diagnóstico nas visitas técnicas.'}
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
            <Label htmlFor="item-biblioteca-name">Nome</Label>
            <Input
              id="item-biblioteca-name"
              invalid={!!errors.name}
              aria-describedby={errors.name ? 'erro-item-biblioteca-name' : undefined}
              {...register('name')}
            />
            {errors.name && (
              <p id="erro-item-biblioteca-name" className="text-destructive text-xs">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="item-biblioteca-type">Tipo</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="item-biblioteca-type" aria-label="Tipo">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ROTULO_TIPO_BIBLIOTECA).map(([valor, rotulo]) => (
                      <SelectItem key={valor} value={valor}>
                        {rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.type && <p className="text-destructive text-xs">{errors.type.message}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => aoMudarAberto(false)}>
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
