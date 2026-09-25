import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { calcularCalagem, salvarCalagem } from '@/api/recursos'
import type { CamadaAnalise, EntradaCalagem, RecomendacaoCalagem } from '@/api/tipos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CamposAmostraSolo } from './CamposAmostraSolo'
import { SeletorAnaliseExtraida } from './SeletorAnaliseExtraida'
import { ResultadoCalculo } from './ResultadoCalculo'
import { BarraAcoesCalculo } from './BarraAcoesCalculo'
import { useCalculoAgronomico } from './useCalculoAgronomico'
import { calagemSchema, paraAmostraApi, type AmostraFormData, type CalagemFormData } from './schemas'

interface AbaCalagemProps {
  readonly talhaoId: number
  readonly amostraInicial: AmostraFormData
  readonly aoMudarAmostra: (amostra: AmostraFormData) => void
}

export function AbaCalagem({ talhaoId, amostraInicial, aoMudarAmostra }: AbaCalagemProps) {
  const form = useForm<CalagemFormData>({
    resolver: zodResolver(calagemSchema),
    defaultValues: {
      ...amostraInicial,
      targetBaseSaturation: 50,
      limestonePrnt: undefined,
      areaHectares: undefined,
    },
  })

  const calculo = useCalculoAgronomico<EntradaCalagem, RecomendacaoCalagem>({
    talhaoId,
    calcular: calcularCalagem,
    salvar: salvarCalagem,
  })

  const onSubmit = form.handleSubmit(async (valores) => {
    aoMudarAmostra(valores)
    await calculo.executar({
      sample: paraAmostraApi(valores),
      targetBaseSaturation: valores.targetBaseSaturation,
      limestonePrnt: valores.limestonePrnt,
      areaHectares: valores.areaHectares ?? null,
    })
  })

  const erros = form.formState.errors
  const calagem = calculo.resultado


  /** O backend ja entrega em cmolc/dm3 e %, entao aqui nao se converte nada. */
  function preencherComLaudo(camada: CamadaAnalise) {
    form.setValue('calcium', camada.calcium ?? 0)
    form.setValue('magnesium', camada.magnesium ?? 0)
    form.setValue('potassium', camada.potassium ?? 0)
    form.setValue('sodium', camada.sodium ?? 0)
    form.setValue('aluminum', camada.aluminum ?? 0)
    form.setValue('potentialAcidity', camada.potentialAcidity ?? 0)
    form.setValue('unit', 'CMOLC_DM3')
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <SeletorAnaliseExtraida
        idPrefixo="calagem"
        talhaoId={talhaoId}
        aoEscolherCamada={(camada) => preencherComLaudo(camada)}
      />

      <CamposAmostraSolo
        idPrefixo="calagem"
        register={form.register as never}
        errors={erros}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="calagem-v2">Saturação desejada (V2)</Label>
          <Input
            id="calagem-v2"
            type="number"
            step="1"
            inputMode="decimal"
            className="tabular-nums"
            invalid={!!erros.targetBaseSaturation}
            aria-describedby="calagem-v2-ajuda"
            {...form.register('targetBaseSaturation')}
          />
          <p id="calagem-v2-ajuda" className="text-muted-foreground text-xs">
            {erros.targetBaseSaturation?.message ??
              '50% para grãos no Cerrado. No RS e em SC, 65, 75 ou 85% conforme o pH de referência da cultura.'}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="calagem-prnt">PRNT do calcário (%)</Label>
          <Input
            id="calagem-prnt"
            type="number"
            step="1"
            inputMode="decimal"
            className="tabular-nums"
            invalid={!!erros.limestonePrnt}
            aria-describedby="calagem-prnt-ajuda"
            {...form.register('limestonePrnt')}
          />
          <p id="calagem-prnt-ajuda" className="text-muted-foreground text-xs">
            {erros.limestonePrnt?.message ?? 'Vem na nota do corretivo.'}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="calagem-area">Área (ha)</Label>
          <Input
            id="calagem-area"
            type="number"
            step="0.01"
            inputMode="decimal"
            className="tabular-nums"
            invalid={!!erros.areaHectares}
            aria-describedby="calagem-area-ajuda"
            {...form.register('areaHectares')}
          />
          <p id="calagem-area-ajuda" className="text-muted-foreground text-xs">
            {erros.areaHectares?.message ?? 'Opcional. Calcula o total a comprar.'}
          </p>
        </div>
      </div>

      <BarraAcoesCalculo
        calculando={calculo.calculando}
        podeSalvar={calculo.podeSalvar}
        salvando={calculo.salvando}
        salvo={calculo.salvo}
        erro={calculo.erro}
        aoSalvar={() => void calculo.salvarNoTalhao()}
      />

      {calagem && (
        <ResultadoCalculo
          metodo={calagem.method}
          itens={[
            {
              rotulo: 'Dose de calcário',
              valor: calagem.dosePerHectareTons,
              unidade: 't/ha',
              destaque: true,
            },
            {
              rotulo: 'Total para a área',
              valor: calagem.totalTons,
              unidade: 't',
              ausenteExplicacao: 'informe a área',
            },
            { rotulo: 'Saturação atual (V1)', valor: calagem.currentBaseSaturation, unidade: '%' },
            { rotulo: 'CTC total (T)', valor: calagem.totalCec, unidade: 'cmolc/dm³' },
            { rotulo: 'Fator do PRNT (f)', valor: calagem.correctionFactor },
          ]}
        >
          {Number(calagem.dosePerHectareTons) === 0 && (
            <p className="text-muted-foreground text-sm">
              A saturação atual já alcança a desejada — não há calagem a fazer.
            </p>
          )}
        </ResultadoCalculo>
      )}
    </form>
  )
}
