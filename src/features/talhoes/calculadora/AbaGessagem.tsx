import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { calcularGessagem, salvarGessagem } from '@/api/recursos'
import { ROTULO_INDICACAO_GESSAGEM } from '@/api/tipos'
import type { EntradaGessagem, RecomendacaoGessagem } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ResultadoCalculo } from './ResultadoCalculo'
import { BarraAcoesCalculo } from './BarraAcoesCalculo'
import { useCalculoAgronomico } from './useCalculoAgronomico'
import { gessagemSchema, type GessagemFormData } from './schemas'

const CLASSE_SELECT =
  'border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none'

export function AbaGessagem({ talhaoId }: { readonly talhaoId: number }) {
  const form = useForm<GessagemFormData>({
    resolver: zodResolver(gessagemSchema),
    defaultValues: {
      clayContent: 0,
      clayUnit: 'PERCENT',
      cropCycleType: 'ANNUAL',
      subsurfaceAluminumSaturation: undefined,
      subsurfaceCalcium: undefined,
      calciumUnit: 'CMOLC_DM3',
      areaHectares: undefined,
    },
  })

  const calculo = useCalculoAgronomico<EntradaGessagem, RecomendacaoGessagem>({
    talhaoId,
    calcular: calcularGessagem,
    salvar: salvarGessagem,
  })

  const onSubmit = form.handleSubmit(async (valores) => {
    await calculo.executar({
      clayContent: valores.clayContent,
      clayUnit: valores.clayUnit,
      cropCycleType: valores.cropCycleType,
      subsurfaceAluminumSaturation: valores.subsurfaceAluminumSaturation ?? null,
      subsurfaceCalcium: valores.subsurfaceCalcium ?? null,
      calciumUnit: valores.calciumUnit,
      areaHectares: valores.areaHectares ?? null,
    })
  })

  const erros = form.formState.errors
  const gessagem = calculo.resultado

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="gessagem-argila">Teor de argila</Label>
          <Input
            id="gessagem-argila"
            type="number"
            step="0.1"
            inputMode="decimal"
            placeholder="35"
            className="tabular-nums"
            invalid={!!erros.clayContent}
            aria-describedby="gessagem-argila-erro"
            {...form.register('clayContent')}
          />
          {erros.clayContent && (
            <p id="gessagem-argila-erro" role="alert" className="text-destructive text-xs">
              {erros.clayContent.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="gessagem-unidade-argila">Unidade da argila</Label>
          <select
            id="gessagem-unidade-argila"
            className={CLASSE_SELECT}
            {...form.register('clayUnit')}
          >
            <option value="PERCENT">%</option>
            <option value="G_KG">g/kg</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="gessagem-ciclo">Ciclo da cultura</Label>
          <select
            id="gessagem-ciclo"
            className={CLASSE_SELECT}
            aria-describedby="gessagem-ciclo-ajuda"
            {...form.register('cropCycleType')}
          >
            <option value="ANNUAL">Anual (fator 50)</option>
            <option value="PERENNIAL">Perene (fator 75)</option>
          </select>
          <p id="gessagem-ciclo-ajuda" className="text-muted-foreground text-xs">
            Anuais corrigem 20–60 cm; perenes, 20–80 cm.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="gessagem-area">Área (ha)</Label>
          <Input
            id="gessagem-area"
            type="number"
            step="0.01"
            inputMode="decimal"
            className="tabular-nums"
            invalid={!!erros.areaHectares}
            {...form.register('areaHectares')}
          />
          <p className="text-muted-foreground text-xs">
            {erros.areaHectares?.message ?? 'Opcional.'}
          </p>
        </div>
      </div>

      <fieldset className="border-border space-y-4 rounded-lg border p-4">
        <legend className="text-foreground px-1 text-sm font-medium">
          Camada subsuperficial (20–40 cm)
        </legend>
        <p className="text-muted-foreground text-xs">
          Opcional, mas é o que decide a indicação. Sem esses dados a resposta fica
          indefinida — nunca &quot;não precisa&quot;.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="gessagem-m">Saturação por alumínio (%)</Label>
            <Input
              id="gessagem-m"
              type="number"
              step="0.1"
              inputMode="decimal"
              className="tabular-nums"
              invalid={!!erros.subsurfaceAluminumSaturation}
              {...form.register('subsurfaceAluminumSaturation')}
            />
            {erros.subsurfaceAluminumSaturation && (
              <p role="alert" className="text-destructive text-xs">
                {erros.subsurfaceAluminumSaturation.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="gessagem-ca">Cálcio</Label>
            <Input
              id="gessagem-ca"
              type="number"
              step="0.01"
              inputMode="decimal"
              className="tabular-nums"
              invalid={!!erros.subsurfaceCalcium}
              {...form.register('subsurfaceCalcium')}
            />
            {erros.subsurfaceCalcium && (
              <p role="alert" className="text-destructive text-xs">
                {erros.subsurfaceCalcium.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="gessagem-unidade-ca">Unidade do cálcio</Label>
            <select
              id="gessagem-unidade-ca"
              className={CLASSE_SELECT}
              {...form.register('calciumUnit')}
            >
              <option value="CMOLC_DM3">cmolc/dm³</option>
              <option value="MMOLC_DM3">mmolc/dm³</option>
            </select>
          </div>
        </div>
      </fieldset>

      <BarraAcoesCalculo
        calculando={calculo.calculando}
        podeSalvar={calculo.podeSalvar}
        salvando={calculo.salvando}
        salvo={calculo.salvo}
        erro={calculo.erro}
        aoSalvar={() => void calculo.salvarNoTalhao()}
      />

      {gessagem && (
        <ResultadoCalculo
          metodo={gessagem.method}
          itens={[
            {
              rotulo: 'Dose de gesso',
              valor: gessagem.dosePerHectareKg,
              unidade: 'kg/ha',
              destaque: true,
            },
            {
              rotulo: 'Total para a área',
              valor: gessagem.totalKg,
              unidade: 'kg',
              ausenteExplicacao: 'informe a área',
            },
          ]}
        >
          <div className="space-y-2">
            <Badge variant={gessagem.recommendation === 'RECOMMENDED' ? 'warning' : 'default'}>
              {ROTULO_INDICACAO_GESSAGEM[gessagem.recommendation]}
            </Badge>
            <p className="text-muted-foreground text-sm">{gessagem.recommendationReason}</p>
          </div>
        </ResultadoCalculo>
      )}
    </form>
  )
}
