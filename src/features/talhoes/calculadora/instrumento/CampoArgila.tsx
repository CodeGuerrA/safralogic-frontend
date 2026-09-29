import type { UnidadeArgila } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { Registrador } from './Registrador'
import { avisoAtipico, textoFaixa, useFaixasPlausiveis } from './faixas'
import { CLASSE_SELECT } from './painel'

interface CampoArgilaProps {
  readonly id: string
  readonly rotulo: string
  readonly valor: string
  readonly unidade: UnidadeArgila
  readonly aoMudarValor: (valor: string) => void
  readonly aoMudarUnidade: (unidade: UnidadeArgila) => void
  readonly erro?: string
  readonly ajuda: string
}

/**
 * Teor de argila na unidade do laudo (% ou g/kg): quem converte é o backend. A
 * faixa plausível está em %; em g/kg ela não se aplica ao número digitado.
 */
export function CampoArgila({
  id,
  rotulo,
  valor,
  unidade,
  aoMudarValor,
  aoMudarUnidade,
  erro,
  ajuda,
}: CampoArgilaProps) {
  const faixaArgila = useFaixasPlausiveis('CMOLC_DM3').get('CLAY')
  const emPercentual = unidade === 'PERCENT'
  return (
    <>
      <Registrador
        id={id}
        rotulo={rotulo}
        unidade={emPercentual ? '%' : 'g/kg'}
        exemplo={emPercentual ? '35' : '350'}
        valor={valor}
        aoMudar={aoMudarValor}
        faixa={emPercentual ? textoFaixa(faixaArgila) : undefined}
        erro={erro}
        atipico={emPercentual ? avisoAtipico(valor, faixaArgila, '%') : undefined}
        ajuda={ajuda}
      />
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-unidade`}>Unidade da argila</Label>
        <select
          id={`${id}-unidade`}
          value={unidade}
          onChange={(evento) => aoMudarUnidade(evento.target.value as UnidadeArgila)}
          className={CLASSE_SELECT}
        >
          <option value="PERCENT">%</option>
          <option value="G_KG">g/kg</option>
        </select>
      </div>
    </>
  )
}
