import { Controller, useWatch } from 'react-hook-form'
import type { ItemBiblioteca } from '@/api/tipos'
import { ROTULO_TIPO_BIBLIOTECA } from '@/api/tipos'
import { useItemBibliotecaForm } from './useItemBibliotecaForm'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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
  const { register, control, errors, isSubmitting, alterado, onSubmit, erroApi } =
    useItemBibliotecaForm(item, aberto, (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    })
  const [nome, tipo] = useWatch({ control, name: ['name', 'type'] })

  const faltam = (nome?.trim() ? 0 : 1) + (tipo ? 0 : 1)

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={item ? 'Editar item da biblioteca' : 'Cadastrar item na biblioteca'}
      descricao={
        item
          ? 'Atualize o nome ou o tipo do item do catálogo.'
          : 'Pragas, doenças e deficiências ficam disponíveis para diagnóstico nas visitas técnicas.'
      }
      rotuloPrincipal="Salvar item"
      aoEnviar={onSubmit}
      enviando={isSubmitting}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde={item ? 'as alterações' : 'o cadastro'}
      faltam={faltam}
      paraQue="salvar o item"
      resumo={{
        titulo: 'Resumo do item',
        linhas: [
          {
            rotulo: 'Tipo',
            valor: tipo ? ROTULO_TIPO_BIBLIOTECA[tipo] : undefined,
            vazio: 'Escolha o tipo',
          },
          { rotulo: 'Nome', valor: nome?.trim(), vazio: 'Digite o nome' },
          {
            rotulo: 'Depois de salvar',
            valor: 'O item entra na biblioteca e pode ser escolhido no diagnóstico das visitas.',
            vazio: '',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="O que é"
        description="Praga, doença ou deficiência: o tipo define onde o item aparece no diagnóstico."
      >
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
          {errors.type && <p className="text-meta text-destructive-strong font-medium">{errors.type.message}</p>}
        </div>
      </FormSection>

      <FormSection
        number={2}
        title="Como se chama"
        description="O nome como o técnico procura e reconhece o item em campo."
      >
        <div className="space-y-2">
          <Label htmlFor="item-biblioteca-name">Nome</Label>
          <Input
            id="item-biblioteca-name"
            invalid={!!errors.name}
            aria-describedby={errors.name ? 'erro-item-biblioteca-name' : undefined}
            {...register('name')}
          />
          {errors.name && (
            <p id="erro-item-biblioteca-name" className="text-meta text-destructive-strong font-medium">
              {errors.name.message}
            </p>
          )}
        </div>
      </FormSection>
    </ModalPadrao>
  )
}
