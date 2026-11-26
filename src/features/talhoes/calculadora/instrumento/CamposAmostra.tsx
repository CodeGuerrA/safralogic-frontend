import type { AtributoComFaixa, UnidadeCation } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { Registrador } from './Registrador'
import { opcoesDaUnidadeDoPotassio, type UnidadeDoPotassio } from './potassio'
import { avisoAtipico, textoFaixa, useFaixasPlausiveis } from './faixas'
import type { CampoNumerico, EntradasCalculadora, Montagem } from './entradas'
import {
  CLASSE_GRUPO,
  CLASSE_SELECT,
  ROTULO_UNIDADE_CATION,
} from './painel'

interface Teor {
  readonly campo: CampoNumerico
  readonly atributo: AtributoComFaixa
  readonly rotulo: string
  readonly exemplo: string
  /** O teor que o método dispensa: o campo diz "opcional" no lugar do exemplo. */
  readonly opcional?: boolean
}

const TEORES: readonly Teor[] = [
  { campo: 'calcium', atributo: 'CALCIUM', rotulo: 'Cálcio (Ca²⁺)', exemplo: '2,5' },
  {
    campo: 'magnesium',
    atributo: 'MAGNESIUM',
    rotulo: 'Magnésio (Mg²⁺)',
    exemplo: '1,2',
  },
  { campo: 'potassium', atributo: 'POTASSIUM', rotulo: 'Potássio (K⁺)', exemplo: '0,30' },
  {
    campo: 'sodium',
    atributo: 'SODIUM',
    rotulo: 'Sódio (Na⁺)',
    exemplo: '0,1',
    opcional: true,
  },
  {
    campo: 'aluminum',
    atributo: 'ALUMINUM',
    rotulo: 'Alumínio (Al³⁺)',
    exemplo: '0,5',
    opcional: true,
  },
  {
    campo: 'potentialAcidity',
    atributo: 'POTENTIAL_ACIDITY',
    rotulo: 'Acidez potencial (H+Al)',
    exemplo: '6,0',
  },
]

interface CamposAmostraProps {
  readonly entradas: EntradasCalculadora
  readonly alterar: (mudanca: Partial<EntradasCalculadora>) => void
  readonly erros: Montagem<unknown>['erros']
  /** Teores que o método exige mesmo sendo opcionais nos outros (o Al na calagem de MG). */
  readonly exigidos?: readonly CampoNumerico[]
  /** Erro do backend para o K (acima do limite): aparece no campo, sem esperar sair dele. */
  readonly erroDoPotassio?: string | null
}

/**
 * Os registradores da amostra (0–20 cm), compartilhados pelos métodos (índices,
 * balanço e calagens): o laudo digitado em um método vale nos outros. A faixa plausível
 * acompanha a unidade escolhida — o que pega o erro de unidade antes da dose.
 */
export function CamposAmostra({
  entradas,
  alterar,
  erros,
  exigidos = [],
  erroDoPotassio = null,
}: CamposAmostraProps) {
  const faixas = useFaixasPlausiveis(entradas.unit)
  const unidade = ROTULO_UNIDADE_CATION[entradas.unit]
  const emMg = entradas.potassiumUnit === 'MG_DM3'

  return (
    <fieldset className={CLASSE_GRUPO}>
      <legend className="sr-only">Teores da amostra, camada de 0–20 cm</legend>

      <div className="max-w-sm space-y-1.5">
        <Label htmlFor="amostra-unidade">Unidade dos teores</Label>
        <select
          id="amostra-unidade"
          value={entradas.unit}
          onChange={(evento) => alterar({ unit: evento.target.value as UnidadeCation })}
          aria-describedby="amostra-unidade-ajuda"
          className={CLASSE_SELECT}
        >
          <option value="CMOLC_DM3">cmolc/dm³</option>
          <option value="MMOLC_DM3">mmolc/dm³</option>
        </select>
        <p
          id="amostra-unidade-ajuda"
          className="text-muted-foreground text-meta leading-relaxed"
        >
          Confira no cabeçalho do laudo: trocar a unidade muda a dose em dez vezes.
        </p>
      </div>

      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 min-[1280px]:grid-cols-2 2xl:grid-cols-3">
        {TEORES.map((teor) => {
          const faixa = faixas.get(teor.atributo)
          const opcional = teor.opcional === true && !exigidos.includes(teor.campo)
          const doPotassio = teor.campo === 'potassium'
          return (
            <Registrador
              key={teor.campo}
              id={`amostra-${teor.campo}`}
              rotulo={teor.rotulo}
              unidade={unidade}
              exemplo={opcional ? 'opcional' : teor.exemplo}
              valor={entradas[teor.campo]}
              aoMudar={(valor) => alterar({ [teor.campo]: valor })}
              // Em mg/dm³ a faixa plausível (em cmolc/dm³) não vale para o número digitado.
              faixa={doPotassio && emMg ? undefined : textoFaixa(faixa)}
              erro={
                doPotassio
                  ? (erros.potassium ?? erroDoPotassio ?? undefined)
                  : erros[teor.campo]
              }
              erroImediato={doPotassio && !erros.potassium && erroDoPotassio !== null}
              atipico={
                doPotassio && emMg
                  ? undefined
                  : avisoAtipico(entradas[teor.campo], faixa, unidade)
              }
              seletorDeUnidade={
                doPotassio
                  ? {
                      valor: entradas.potassiumUnit,
                      opcoes: opcoesDaUnidadeDoPotassio(unidade),
                      aoMudar: (valor) =>
                        alterar({ potassiumUnit: valor as UnidadeDoPotassio }),
                      rotulo: 'Unidade do potássio',
                    }
                  : undefined
              }
            />
          )
        })}
      </div>
    </fieldset>
  )
}
