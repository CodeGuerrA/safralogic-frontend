import { CamposPreco } from './CamposPreco'
import { Registrador } from './Registrador'
import type { EntradasCalculadora, Montagem } from './entradas'
import { CLASSE_GRUPO, CLASSE_LEGENDA } from './painel'

interface CamposCalcarioProps {
  readonly entradas: EntradasCalculadora
  readonly alterar: (mudanca: Partial<EntradasCalculadora>) => void
  readonly erros: Montagem<unknown>['erros']
}

/**
 * O calcário comprado, como ele vai para o solo (CALC-04) e quanto custa (CALC-10),
 * comuns aos três métodos de calagem (V%, SMP e Al/Ca+Mg): é o mesmo produto e o
 * mesmo talhão. Os limites ao lado são os que o backend aceita.
 */
export function CamposCalcario({ entradas, alterar, erros }: CamposCalcarioProps) {
  return (
    <>
      <fieldset className={CLASSE_GRUPO}>
        <legend className={CLASSE_LEGENDA}>Calcário e aplicação</legend>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Registrador
            id="calcario-prnt"
            rotulo="PRNT do calcário"
            unidade="%"
            exemplo="85"
            faixa="maior que 0, até 200"
            valor={entradas.limestonePrnt}
            aoMudar={(valor) => alterar({ limestonePrnt: valor })}
            erro={erros.limestonePrnt}
            ajuda="Na nota ou no rótulo do calcário. Não há valor padrão."
          />
          <Registrador
            id="calcario-area"
            rotulo="Área a corrigir"
            unidade="ha"
            exemplo="opcional"
            valor={entradas.areaHectares}
            aoMudar={(valor) => alterar({ areaHectares: valor })}
            erro={erros.areaHectares}
            ajuda="Vem do cadastro do talhão; dá o total a comprar."
          />
          <Registrador
            id="calcario-profundidade"
            rotulo="Profundidade de incorporação"
            unidade="cm"
            faixa="de 5 a 40"
            valor={entradas.incorporationDepthCm}
            aoMudar={(valor) => alterar({ incorporationDepthCm: valor })}
            erro={erros.incorporationDepthCm}
            ajuda="20 cm é a referência dos manuais; 30 cm multiplica a dose por 1,5 (Embrapa, 2021)."
          />
          <Registrador
            id="calcario-superficie"
            rotulo="Superfície coberta"
            unidade="%"
            faixa="de 1 a 100"
            valor={entradas.coveredSurfacePercent}
            aoMudar={(valor) => alterar({ coveredSurfacePercent: valor })}
            erro={erros.coveredSurfacePercent}
            ajuda="100% em área total; em faixa ou na linha, a fração do terreno que recebe o calcário."
          />
        </div>
      </fieldset>
      <CamposPreco
        idPrefixo="calcario"
        produto="calcário"
        campoPreco="limestonePrice"
        campoFrete="limestoneFreight"
        entradas={entradas}
        alterar={alterar}
        erros={erros}
      />
    </>
  )
}
