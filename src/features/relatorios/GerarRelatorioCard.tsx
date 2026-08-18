import { Controller } from 'react-hook-form'
import { TriangleAlert } from 'lucide-react'
import { ROTULO_TIPO_RELATORIO } from '@/api/tipos'
import type { Relatorio } from '@/api/tipos'
import { useGerarRelatorioForm } from './useGerarRelatorioForm'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface GerarRelatorioCardProps {
  readonly aoGerar: (relatorio: Relatorio) => void
}

export function GerarRelatorioCard({ aoGerar }: GerarRelatorioCardProps) {
  const {
    control,
    errors,
    isSubmitting,
    onSubmit,
    erroApi,
    fazendas,
    talhoesDaFazenda,
    ciclos,
    carregandoCiclos,
    farmId,
    fieldId,
  } = useGerarRelatorioForm(aoGerar)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gerar relatório</CardTitle>
      </CardHeader>
      <CardContent>
        {erroApi && (
          <div
            role="alert"
            className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mb-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{erroApi}</span>
          </div>
        )}

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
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
                <p className="text-destructive text-xs">{errors.farmId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="relatorio-talhao">Talhão</Label>
              <Controller
                name="fieldId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={!farmId}>
                    <SelectTrigger id="relatorio-talhao" aria-label="Talhão">
                      <SelectValue placeholder={farmId ? 'Selecione' : 'Escolha a fazenda antes'} />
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
                <p className="text-destructive text-xs">{errors.fieldId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="relatorio-safra">Safra</Label>
              <Controller
                name="cycleId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={!fieldId}>
                    <SelectTrigger id="relatorio-safra" aria-label="Safra">
                      <SelectValue
                        placeholder={
                          !fieldId
                            ? 'Escolha o talhão antes'
                            : carregandoCiclos
                              ? 'Carregando...'
                              : ciclos.length === 0
                                ? 'Nenhuma safra'
                                : 'Nenhuma (opcional)'
                        }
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

          <div className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3">
            <div>
              <Label htmlFor="relatorio-ia">Incluir síntese da IA</Label>
              <p className="text-muted-foreground mt-0.5 text-xs">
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

          <Button type="submit" loading={isSubmitting}>
            {isSubmitting ? 'Gerando...' : 'Gerar PDF'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
