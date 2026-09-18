import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { calcularBalancoCations, salvarBalancoCations } from '@/api/recursos'
import { ROTULO_CLASSE_BALANCO } from '@/api/tipos'
import type {
  AmostraSolo,
  BalancoCations,
  CamadaAnalise,
  IndicadorBalancoCations,
} from '@/api/tipos'
import { CamposAmostraSolo } from './CamposAmostraSolo'
import { SeletorAnaliseExtraida } from './SeletorAnaliseExtraida'
import { ResultadoCalculo, type ItemResultado } from './ResultadoCalculo'
import { BarraAcoesCalculo } from './BarraAcoesCalculo'
import { useCalculoAgronomico } from './useCalculoAgronomico'
import { amostraSchema, paraAmostraApi, type AmostraFormData } from './schemas'
import { fixarCasas } from '@/lib/formatadores'

interface AbaBalancoCationsProps {
  readonly talhaoId: number
  readonly amostraInicial: AmostraFormData
  readonly aoMudarAmostra: (amostra: AmostraFormData) => void
}

/**
 * Cada indicador vira um cartão com valor, classe e a faixa adequada da
 * fonte. O backend fixa uma casa decimal nos sete indicadores. Sem valor (Mg
 * ou K iguais a zero na amostra) o cartão mostra o motivo que o backend mandou.
 */
function itemDe(
  rotulo: string,
  indicador: IndicadorBalancoCations,
  unidade?: string,
): ItemResultado {
  const sufixo = unidade ? ` ${unidade}` : ''
  return {
    rotulo,
    valor: fixarCasas(indicador.value, 1),
    unidade,
    ausenteExplicacao: indicador.reason ?? undefined,
    interpretacao: indicador.interpretation
      ? {
          rotulo: ROTULO_CLASSE_BALANCO[indicador.interpretation],
          variante: indicador.interpretation === 'ADEQUATE' ? 'success' : 'warning',
        }
      : undefined,
    faixa: `${indicador.adequateLowerBound} a ${indicador.adequateUpperBound}${sufixo}`,
  }
}

export function AbaBalancoCations({
  talhaoId,
  amostraInicial,
  aoMudarAmostra,
}: AbaBalancoCationsProps) {
  const form = useForm<AmostraFormData>({
    resolver: zodResolver(amostraSchema),
    defaultValues: amostraInicial,
  })

  const calculo = useCalculoAgronomico<AmostraSolo, BalancoCations>({
    talhaoId,
    calcular: calcularBalancoCations,
    salvar: salvarBalancoCations,
  })

  const onSubmit = form.handleSubmit(async (valores) => {
    aoMudarAmostra(valores)
    await calculo.executar(paraAmostraApi(valores))
  })

  const balanco = calculo.resultado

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
        idPrefixo="balanco"
        talhaoId={talhaoId}
        aoEscolherCamada={(camada) => preencherComLaudo(camada)}
      />

      <CamposAmostraSolo
        idPrefixo="balanco"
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

      {balanco && (
        <ResultadoCalculo
          metodo={balanco.method}
          itens={[
            itemDe('Relação Ca/Mg', balanco.calciumMagnesiumRatio),
            itemDe('Relação Ca/K', balanco.calciumPotassiumRatio),
            itemDe('Relação Mg/K', balanco.magnesiumPotassiumRatio),
            itemDe('Relação (Ca+Mg)/K', balanco.calciumPlusMagnesiumPotassiumRatio),
            itemDe('Ca na CTC', balanco.calciumSaturation, '%'),
            itemDe('Mg na CTC', balanco.magnesiumSaturation, '%'),
            itemDe('K na CTC', balanco.potassiumSaturation, '%'),
          ]}
        />
      )}
    </form>
  )
}
