import { useMemo } from 'react'
import { calcularGessagem, salvarGessagem } from '@/api/recursos'
import type { CicloCultura, UnidadeArgila, UnidadeCation } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { CLASSE_SUPERFICIE_PAINEL } from './PaineisAmostra'
import { Registrador } from './Registrador'
import { montarGessagem } from './entradas'
import { avisoAtipico, textoFaixa, useFaixasPlausiveis } from './faixas'
import { leituraGessagem } from './leituras'
import {
  CLASSE_GRUPO,
  CLASSE_LEGENDA,
  CLASSE_SELECT,
  ROTULO_UNIDADE_CATION,
  type PropsPainel,
} from './painel'
import { usePainelAoVivo } from './usePainelAoVivo'

/**
 * Gessagem pela argila (Circular Técnica 32). A indicação depende da camada de
 * 20–40 cm (m% acima de 20% ou Ca abaixo de 0,5 cmolc/dm³); sem esses dados a
 * resposta fica indefinida — nunca "não precisa".
 */
export function PainelGessagem({ talhaoId, uf, entradas, alterar, aoLer }: PropsPainel) {
  const montagem = useMemo(() => montarGessagem(entradas, uf), [entradas, uf])
  const faixasCalcio = useFaixasPlausiveis(entradas.calciumUnit)
  const faixaArgila = useFaixasPlausiveis('CMOLC_DM3').get('CLAY')
  const faixaCalcio = faixasCalcio.get('CALCIUM')
  const unidadeCalcio = ROTULO_UNIDADE_CATION[entradas.calciumUnit]
  // A faixa da argila está em %; em g/kg ela não se aplica ao número digitado.
  const argilaEmPercentual = entradas.clayUnit === 'PERCENT'

  usePainelAoVivo({
    chave: 'gessagem',
    talhaoId,
    montagem,
    calcular: calcularGessagem,
    salvar: salvarGessagem,
    ler: leituraGessagem,
    aoLer,
  })

  return (
    <div className={CLASSE_SUPERFICIE_PAINEL}>
      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Argila e cultura</legend>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Registrador
            id="gesso-argila"
            rotulo="Teor de argila"
            unidade={argilaEmPercentual ? '%' : 'g/kg'}
            exemplo="35"
            valor={entradas.clayContent}
            aoMudar={(valor) => alterar({ clayContent: valor })}
            faixa={argilaEmPercentual ? textoFaixa(faixaArgila) : undefined}
            erro={montagem.erros.clayContent}
            atipico={
              argilaEmPercentual
                ? avisoAtipico(entradas.clayContent, faixaArgila, '%')
                : undefined
            }
            ajuda="A Circular Técnica 32 pede a argila junto das amostras de 20–40 cm."
          />
          <div className="space-y-1.5">
            <Label htmlFor="gesso-unidade-argila">Unidade da argila</Label>
            <select
              id="gesso-unidade-argila"
              value={entradas.clayUnit}
              onChange={(evento) =>
                alterar({ clayUnit: evento.target.value as UnidadeArgila })
              }
              className={CLASSE_SELECT}
            >
              <option value="PERCENT">%</option>
              <option value="G_KG">g/kg</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gesso-ciclo">Ciclo da cultura</Label>
            <select
              id="gesso-ciclo"
              value={entradas.cropCycleType}
              onChange={(evento) =>
                alterar({ cropCycleType: evento.target.value as CicloCultura })
              }
              aria-describedby="gesso-ciclo-ajuda"
              className={CLASSE_SELECT}
            >
              <option value="ANNUAL">Anual (50 × argila)</option>
              <option value="PERENNIAL">Perene (75 × argila)</option>
            </select>
            <p
              id="gesso-ciclo-ajuda"
              className="text-muted-foreground text-xs leading-relaxed"
            >
              Anuais corrigem 20–60 cm; perenes, 20–80 cm.
            </p>
          </div>
          <Registrador
            id="gesso-area"
            rotulo="Área a corrigir"
            unidade="ha"
            exemplo="opcional"
            valor={entradas.areaHectares}
            aoMudar={(valor) => alterar({ areaHectares: valor })}
            erro={montagem.erros.areaHectares}
            ajuda="Vem do cadastro do talhão; dá o total a comprar."
          />
        </div>
      </fieldset>

      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>
          Camada de 20–40 cm, que decide a indicação
        </legend>
        <p className="text-muted-foreground text-xs leading-relaxed">
          Opcionais, mas sem eles a indicação fica indefinida — nunca “não precisa”.
        </p>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          <Registrador
            id="gesso-m"
            rotulo="Saturação por alumínio (m)"
            unidade="%"
            faixa="de 0 a 100"
            exemplo="opcional"
            valor={entradas.subsurfaceAluminumSaturation}
            aoMudar={(valor) => alterar({ subsurfaceAluminumSaturation: valor })}
            erro={montagem.erros.subsurfaceAluminumSaturation}
          />
          <Registrador
            id="gesso-ca"
            rotulo="Cálcio (Ca²⁺)"
            unidade={unidadeCalcio}
            exemplo="opcional"
            valor={entradas.subsurfaceCalcium}
            aoMudar={(valor) => alterar({ subsurfaceCalcium: valor })}
            faixa={textoFaixa(faixaCalcio)}
            erro={montagem.erros.subsurfaceCalcium}
            atipico={avisoAtipico(entradas.subsurfaceCalcium, faixaCalcio, unidadeCalcio)}
          />
          <div className="space-y-1.5">
            <Label htmlFor="gesso-unidade-ca">Unidade do cálcio</Label>
            <select
              id="gesso-unidade-ca"
              value={entradas.calciumUnit}
              onChange={(evento) =>
                alterar({ calciumUnit: evento.target.value as UnidadeCation })
              }
              className={CLASSE_SELECT}
            >
              <option value="CMOLC_DM3">cmolc/dm³</option>
              <option value="MMOLC_DM3">mmolc/dm³</option>
            </select>
          </div>
        </div>
      </fieldset>
    </div>
  )
}
