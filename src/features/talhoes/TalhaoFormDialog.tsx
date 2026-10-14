import { Controller, useWatch } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { listarFazendas } from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { useTalhaoForm } from './useTalhaoForm'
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

  const { register, control, errors, isSubmitting, alterado, onSubmit, erroApi } =
    useTalhaoForm(talhao, fazendaFixaId, aberto, (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    })

  const [farmId, identification, area, soilType, crop] = useWatch({
    control,
    name: ['farmId', 'identification', 'area', 'soilType', 'crop'],
  })

  const escolheFazenda = !talhao && !fazendaFixaId
  const areaValida = Number.isFinite(area) && area >= 0.01
  const nomeDaFazenda = (fazendas.data ?? []).find((f) => String(f.id) === farmId)?.name
  const faltam =
    (escolheFazenda && !farmId ? 1 : 0) +
    (identification?.trim() ? 0 : 1) +
    (areaValida ? 0 : 1) +
    (soilType?.trim() ? 0 : 1)

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={talhao ? 'Editar talhão' : 'Cadastrar talhão'}
      descricao={
        talhao
          ? 'Atualize os dados do talhão.'
          : 'É no talhão que acontecem visitas, operações, análise de solo e ciclos.'
      }
      rotuloPrincipal="Salvar talhão"
      aoEnviar={onSubmit}
      enviando={isSubmitting}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde={talhao ? 'as alterações' : 'o cadastro'}
      faltam={faltam}
      paraQue="salvar o talhão"
      resumo={{
        titulo: 'Resumo do talhão',
        linhas: [
          { rotulo: 'Fazenda', valor: nomeDaFazenda, vazio: 'Escolha a fazenda' },
          { rotulo: 'Identificação', valor: identification?.trim(), vazio: 'Dê um nome ao talhão' },
          {
            rotulo: 'Área',
            valor: areaValida ? `${area.toLocaleString('pt-BR')} ha` : undefined,
            vazio: 'Digite a área em hectares',
          },
          { rotulo: 'Solo', valor: soilType?.trim(), vazio: 'Digite o tipo de solo' },
          { rotulo: 'Cultura atual', valor: crop?.trim(), vazio: 'Sem cultura informada' },
          {
            rotulo: 'Depois de salvar',
            valor: 'O talhão entra na fazenda e já pode receber laudos e operações.',
            vazio: '',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Fazenda e identificação"
        description="A fazenda a que o talhão pertence e o nome pelo qual você o reconhece no campo."
      >
        {escolheFazenda && (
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
              <p className="text-meta text-destructive-strong font-medium">
                {errors.farmId.message}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="talhao-identification">Identificação</Label>
          <Input
            id="talhao-identification"
            placeholder="Gleba A"
            invalid={!!errors.identification}
            aria-describedby={errors.identification ? 'erro-talhao-identification' : undefined}
            {...register('identification')}
          />
          {errors.identification && (
            <p
              id="erro-talhao-identification"
              className="text-meta text-destructive-strong font-medium"
            >
              {errors.identification.message}
            </p>
          )}
        </div>
      </FormSection>

      <FormSection
        number={2}
        title="Área e solo"
        description="A área em hectares e o tipo de solo, que o cálculo de adubação e calagem usa."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="talhao-area">Área (ha)</Label>
            <Input
              id="talhao-area"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              invalid={!!errors.area}
              aria-describedby={errors.area ? 'erro-talhao-area' : undefined}
              {...register('area', { valueAsNumber: true })}
            />
            {errors.area && (
              <p id="erro-talhao-area" className="text-meta text-destructive-strong font-medium">
                {errors.area.message}
              </p>
            )}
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
              <p id="erro-talhao-soil" className="text-meta text-destructive-strong font-medium">
                {errors.soilType.message}
              </p>
            )}
          </div>
        </div>
      </FormSection>

      <FormSection
        number={3}
        title="Cultura"
        description="O que está plantado hoje, para o histórico e as recomendações do talhão."
        optional
      >
        <div className="space-y-2">
          <Label htmlFor="talhao-crop">
            Cultura atual <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>
          <Input id="talhao-crop" placeholder="Soja" {...register('crop')} />
        </div>
      </FormSection>
    </ModalPadrao>
  )
}
