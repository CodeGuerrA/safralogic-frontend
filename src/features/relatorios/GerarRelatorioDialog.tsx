import { Controller, useWatch } from 'react-hook-form'
import { ROTULO_TIPO_RELATORIO } from '@/api/tipos'
import type { Relatorio } from '@/api/tipos'
import { useGerarRelatorioForm } from './useGerarRelatorioForm'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface GerarRelatorioDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly aoGerar: (relatorio: Relatorio) => void
}

function placeholderSafra(
  fieldId: string,
  carregandoCiclos: boolean,
  totalCiclos: number,
) {
  if (!fieldId) return 'Escolha o talhão antes'
  if (carregandoCiclos) return 'Carregando...'
  if (totalCiclos === 0) return 'Nenhuma safra'
  return 'Nenhuma (opcional)'
}

export function GerarRelatorioDialog({
  aberto,
  aoMudarAberto,
  aoGerar,
}: GerarRelatorioDialogProps) {
  const {
    control,
    errors,
    isSubmitting,
    alterado,
    limpar,
    onSubmit,
    erroApi,
    fazendas,
    talhoesDaFazenda,
    ciclos,
    carregandoCiclos,
    farmId,
    fieldId,
  } = useGerarRelatorioForm((relatorio) => {
    aoMudarAberto(false)
    aoGerar(relatorio)
  })

  const [cycleId, type, useAi] = useWatch({ control, name: ['cycleId', 'type', 'useAi'] })
  const nomeDaFazenda = fazendas.find((f) => String(f.id) === farmId)?.name
  const nomeDoTalhao = talhoesDaFazenda.find((t) => String(t.id) === fieldId)?.name
  const nomeDaSafra = ciclos.find((c) => String(c.id) === cycleId)?.name
  const faltam = (farmId ? 0 : 1) + (fieldId ? 0 : 1)

  function mudarAberto(abrir: boolean) {
    if (!abrir) limpar()
    aoMudarAberto(abrir)
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={mudarAberto}
      titulo="Gerar relatório"
      descricao="O PDF fica na lista para ver, baixar e enviar ao produtor."
      rotuloPrincipal="Gerar PDF"
      aoEnviar={onSubmit}
      enviando={isSubmitting}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde="o relatório"
      faltam={faltam}
      paraQue="gerar o relatório"
      resumo={{
        titulo: 'Resumo do relatório',
        linhas: [
          { rotulo: 'Fazenda', valor: nomeDaFazenda, vazio: 'Escolha a fazenda' },
          { rotulo: 'Talhão', valor: nomeDoTalhao, vazio: 'Escolha o talhão' },
          { rotulo: 'Safra', valor: nomeDaSafra, vazio: 'Sem safra escolhida' },
          { rotulo: 'Tipo', valor: ROTULO_TIPO_RELATORIO[type], vazio: 'Escolha o tipo' },
          {
            rotulo: 'Síntese da IA',
            valor: useAi ? 'Incluída' : 'Não incluída',
            vazio: '',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Fazenda e talhão"
        description="De onde sai o relatório. A safra é opcional e limita o relatório a ela."
      >
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="relatorio-fazenda">Fazenda</Label>
            <Controller
              name="farmId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="relatorio-fazenda" aria-label="Fazenda">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {fazendas.map((f) => (
                      <SelectItem key={f.id} value={String(f.id)}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.farmId && (
              <p role="alert" className="text-meta text-destructive-strong font-medium">
                {errors.farmId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="relatorio-talhao">Talhão</Label>
            <Controller
              name="fieldId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!farmId}
                >
                  <SelectTrigger id="relatorio-talhao" aria-label="Talhão">
                    <SelectValue
                      placeholder={farmId ? 'Selecione' : 'Escolha a fazenda antes'}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {talhoesDaFazenda.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.fieldId && (
              <p role="alert" className="text-meta text-destructive-strong font-medium">
                {errors.fieldId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="relatorio-safra">
              Safra <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Controller
              name="cycleId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!fieldId}
                >
                  <SelectTrigger id="relatorio-safra" aria-label="Safra">
                    <SelectValue
                      placeholder={placeholderSafra(
                        fieldId,
                        carregandoCiclos,
                        ciclos.length,
                      )}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {ciclos.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>
      </FormSection>

      <FormSection
        number={2}
        title="Conteúdo"
        description="O tipo de relatório e se a síntese da IA entra no PDF."
      >
        <div className="space-y-2">
          <Label htmlFor="relatorio-tipo">Tipo de relatório</Label>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="relatorio-tipo" aria-label="Tipo de relatório">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ROTULO_TIPO_RELATORIO).map(([valor, rotulo]) => (
                    <SelectItem key={valor} value={valor}>
                      {rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="border-border rounded-controle flex items-center justify-between gap-4 border px-4 py-3">
          <div>
            <Label htmlFor="relatorio-ia">Incluir síntese da IA</Label>
            <p className="text-meta text-muted-foreground mt-0.5">
              Acrescenta resumo da propriedade, análise do ciclo e recomendações. Se a IA
              falhar, o relatório sai sem a síntese.
            </p>
          </div>
          <Controller
            name="useAi"
            control={control}
            render={({ field }) => (
              <Switch
                id="relatorio-ia"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>
      </FormSection>
    </ModalPadrao>
  )
}
