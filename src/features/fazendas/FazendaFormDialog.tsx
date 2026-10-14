import { Controller, useWatch } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { listarProdutores } from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'
import { useFazendaForm } from './useFazendaForm'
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

interface FazendaFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição; ausente = criação. */
  readonly fazenda?: Fazenda | null
  /** Trava o seletor de produtor — usado ao abrir a partir do detalhe dele. */
  readonly produtorFixoId?: number | null
  readonly aoSalvar: (fazenda: Fazenda) => void
}

export function FazendaFormDialog({
  aberto,
  aoMudarAberto,
  fazenda = null,
  produtorFixoId = null,
  aoSalvar,
}: FazendaFormDialogProps) {
  const produtores = useQuery({ queryKey: ['produtores'], queryFn: listarProdutores })

  const { register, control, errors, isSubmitting, alterado, onSubmit, erroApi } =
    useFazendaForm(fazenda, produtorFixoId, aberto, (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    })

  const [nome, cidade, uf, produtorId] = useWatch({
    control,
    name: ['name', 'city', 'state', 'producerId'],
  })

  const ufValida = /^[A-Za-z]{2}$/.test(uf?.trim() ?? '')
  const faltam =
    (nome?.trim().length >= 2 ? 0 : 1) +
    (cidade?.trim().length >= 2 ? 0 : 1) +
    (ufValida ? 0 : 1) +
    (produtorId ? 0 : 1)

  const nomeDoProdutor = (produtores.data ?? []).find(
    (p) => String(p.id) === produtorId,
  )?.name

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={fazenda ? 'Editar fazenda' : 'Cadastrar fazenda'}
      descricao={
        fazenda
          ? 'Atualize os dados da fazenda.'
          : 'Cada fazenda pertence a um produtor e agrupa os talhões dele.'
      }
      rotuloPrincipal="Salvar fazenda"
      aoEnviar={onSubmit}
      enviando={isSubmitting}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde={fazenda ? 'as alterações' : 'o cadastro'}
      faltam={faltam}
      paraQue="salvar a fazenda"
      resumo={{
        titulo: 'Resumo da fazenda',
        linhas: [
          { rotulo: 'Produtor', valor: nomeDoProdutor, vazio: 'Escolha o produtor' },
          { rotulo: 'Nome', valor: nome?.trim(), vazio: 'Digite o nome da fazenda' },
          { rotulo: 'Cidade', valor: cidade?.trim(), vazio: 'Digite a cidade' },
          {
            rotulo: 'UF',
            valor: ufValida ? uf.trim().toUpperCase() : undefined,
            vazio: 'Digite a sigla do estado',
          },
          {
            rotulo: 'Depois de salvar',
            valor: 'A fazenda aparece na lista e já pode receber talhões.',
            vazio: '',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Produtor e nome"
        description="O dono da fazenda e o nome com que ela aparece nas listas e nos relatórios."
      >
        {!fazenda && !produtorFixoId && (
          <div className="space-y-2">
            <Label htmlFor="fazenda-produtor">Produtor</Label>
            <Controller
              name="producerId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="fazenda-produtor" aria-label="Produtor">
                    <SelectValue placeholder="Selecione o produtor" />
                  </SelectTrigger>
                  <SelectContent>
                    {(produtores.data ?? []).map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.producerId && (
              <p className="text-meta text-destructive-strong font-medium">
                {errors.producerId.message}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="fazenda-name">Nome</Label>
          <Input
            id="fazenda-name"
            invalid={!!errors.name}
            aria-describedby={errors.name ? 'erro-fazenda-name' : undefined}
            {...register('name')}
          />
          {errors.name && (
            <p
              id="erro-fazenda-name"
              className="text-meta text-destructive-strong font-medium"
            >
              {errors.name.message}
            </p>
          )}
        </div>
      </FormSection>

      <FormSection
        number={2}
        title="Onde fica"
        description="Cidade e estado onde a fazenda fica, para localizá-la na lista e nos relatórios."
      >
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-5">
          <div className="space-y-2">
            <Label htmlFor="fazenda-city">Cidade</Label>
            <Input
              id="fazenda-city"
              invalid={!!errors.city}
              aria-describedby={errors.city ? 'erro-fazenda-city' : undefined}
              {...register('city')}
            />
            {errors.city && (
              <p
                id="erro-fazenda-city"
                className="text-meta text-destructive-strong font-medium"
              >
                {errors.city.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="fazenda-state">UF</Label>
            <Input
              id="fazenda-state"
              maxLength={2}
              className="text-center uppercase"
              invalid={!!errors.state}
              aria-describedby={errors.state ? 'erro-fazenda-state' : undefined}
              {...register('state')}
            />
            {errors.state && (
              <p
                id="erro-fazenda-state"
                className="text-meta text-destructive-strong font-medium"
              >
                {errors.state.message}
              </p>
            )}
          </div>
        </div>
      </FormSection>
    </ModalPadrao>
  )
}
