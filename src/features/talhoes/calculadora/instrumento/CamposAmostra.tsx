import type { AtributoComFaixa, UnidadeCation } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { Registrador } from './Registrador'
import { avisoAtipico, textoFaixa, useFaixasPlausiveis } from './faixas'
import type { CampoNumerico, EntradasCalculadora, Montagem } from './entradas'
import {
  CLASSE_GRUPO,
  CLASSE_LEGENDA,
  CLASSE_SELECT,
  ROTULO_UNIDADE_CATION,
} from './painel'

interface Teor {
  readonly campo: CampoNumerico
  readonly atributo: AtributoComFaixa
  readonly rotulo: string
  readonly exemplo: string
  /** O que se perde sem o teor, quando o método o dispensa. */
  readonly seOpcional?: string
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
    seOpcional: 'Entra na soma de bases e na PST.',
  },
  {
    campo: 'aluminum',
    atributo: 'ALUMINUM',
    rotulo: 'Alumínio (Al³⁺)',
    exemplo: '0,5',
    seOpcional: 'Sem ele não há CTC efetiva nem m%.',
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
}: CamposAmostraProps) {
  const faixas = useFaixasPlausiveis(entradas.unit)
  const unidade = ROTULO_UNIDADE_CATION[entradas.unit]

  return (
    <fieldset className={CLASSE_GRUPO}>
      <legend className={CLASSE_LEGENDA}>Teores do laudo, camada de 0–20 cm</legend>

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
          className="text-muted-foreground text-xs leading-relaxed"
        >
          Confira no cabeçalho do laudo: trocar a unidade muda a dose em dez vezes.
        </p>
      </div>

      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
        {TEORES.map((teor) => {
          const faixa = faixas.get(teor.atributo)
          const opcional = teor.seOpcional !== undefined && !exigidos.includes(teor.campo)
          return (
            <Registrador
              key={teor.campo}
              id={`amostra-${teor.campo}`}
              rotulo={teor.rotulo}
              unidade={unidade}
              exemplo={opcional ? 'opcional' : teor.exemplo}
              valor={entradas[teor.campo]}
              aoMudar={(valor) => alterar({ [teor.campo]: valor })}
              faixa={textoFaixa(faixa)}
              erro={erros[teor.campo]}
              atipico={avisoAtipico(entradas[teor.campo], faixa, unidade)}
              ajuda={opcional ? `Opcional. ${teor.seOpcional}` : undefined}
            />
          )
        })}
      </div>
    </fieldset>
  )
}
