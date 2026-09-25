import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { calcularIndicesFertilidade, salvarIndicesFertilidade } from '@/api/recursos'
import type { CamadaAnalise, AmostraSolo, IndicesFertilidade } from '@/api/tipos'
import { CamposAmostraSolo } from './CamposAmostraSolo'
import { SeletorAnaliseExtraida } from './SeletorAnaliseExtraida'
import { ResultadoCalculo } from './ResultadoCalculo'
import { BarraAcoesCalculo } from './BarraAcoesCalculo'
import { useCalculoAgronomico } from './useCalculoAgronomico'
import { amostraSchema, paraAmostraApi, type AmostraFormData } from './schemas'

interface AbaIndicesProps {
  readonly talhaoId: number
  readonly amostraInicial: AmostraFormData
  readonly aoMudarAmostra: (amostra: AmostraFormData) => void
}

export function AbaIndices({ talhaoId, amostraInicial, aoMudarAmostra }: AbaIndicesProps) {
  const form = useForm<AmostraFormData>({
    resolver: zodResolver(amostraSchema),
    defaultValues: amostraInicial,
  })

  const calculo = useCalculoAgronomico<AmostraSolo, IndicesFertilidade>({
    talhaoId,
    calcular: calcularIndicesFertilidade,
    salvar: salvarIndicesFertilidade,
  })

  const onSubmit = form.handleSubmit(async (valores) => {
    aoMudarAmostra(valores)
    await calculo.executar(paraAmostraApi(valores))
  })

  const indices = calculo.resultado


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
        idPrefixo="indices"
        talhaoId={talhaoId}
        aoEscolherCamada={(camada) => preencherComLaudo(camada)}
      />

      <CamposAmostraSolo
        idPrefixo="indices"
        register={form.register as never}
        errors={form.formState.errors}
      />

      <BarraAcoesCalculo
        calculando={calculo.calculando}
        podeSalvar={calculo.podeSalvar}
        salvando={calculo.salvando}
        salvo={calculo.salvo}
        erro={calculo.erro}
        aoSalvar={() => void calculo.salvarNoTalhao()}
      />

      {indices && (
        <ResultadoCalculo
          metodo={indices.method}
          itens={[
            { rotulo: 'Soma de bases (SB)', valor: indices.sumOfBases, unidade: 'cmolc/dm³' },
            {
              rotulo: 'CTC efetiva (t)',
              valor: indices.effectiveCec,
              unidade: 'cmolc/dm³',
              ausenteExplicacao: 'exige o Al trocável',
            },
            { rotulo: 'CTC total (T)', valor: indices.totalCec, unidade: 'cmolc/dm³' },
            {
              rotulo: 'Saturação por bases (V)',
              valor: indices.baseSaturation,
              unidade: '%',
              destaque: true,
            },
            {
              rotulo: 'Saturação por alumínio (m)',
              valor: indices.aluminumSaturation,
              unidade: '%',
              ausenteExplicacao: 'exige o Al trocável',
            },
            {
              rotulo: 'Saturação por sódio (PST)',
              valor: indices.sodiumSaturation,
              unidade: '%',
              ausenteExplicacao: 'exige o sódio no laudo',
            },
          ]}
        >
          {indices.aluminumSaturationDescription && (
            <p className="text-muted-foreground text-sm">
              Interpretação do m%:{' '}
              <span className="text-foreground font-medium">
                {indices.aluminumSaturationDescription}
              </span>
            </p>
          )}
          {indices.sodiumSaturationDescription && (
            <p className="text-muted-foreground text-sm">
              Interpretação da PST:{' '}
              <span className="text-foreground font-medium">
                {indices.sodiumSaturationDescription}
              </span>
            </p>
          )}
        </ResultadoCalculo>
      )}
    </form>
  )
}
