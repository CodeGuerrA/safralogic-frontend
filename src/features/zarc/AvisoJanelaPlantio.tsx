import { AlertTriangle } from 'lucide-react'
import { foraDaJanela, mesesIndicados } from './janela'
import { useJanelaPlantio } from './data/janelaPlantio'

interface AvisoJanelaPlantioProps {
  readonly fieldId: number
  readonly type: string
  readonly date: string
}

/**
 * Aviso no agendamento do plantio: a data cai fora da janela do ZARC. Só informa, nunca bloqueia
 * o salvamento (o técnico conhece a região melhor que a tabela). Some quando a operação não é
 * plantio, falta a data ou a janela não está disponível: sem janela não há o que avisar, e o
 * aviso não finge que a data é boa nem ruim.
 */
export function AvisoJanelaPlantio({ fieldId, type, date }: AvisoJanelaPlantioProps) {
  const { data } = useJanelaPlantio(type === 'PLANTING' ? fieldId : null)

  if (type !== 'PLANTING' || !date || !data || !foraDaJanela(data, date)) return null

  const indicados = mesesIndicados(data.crops)
  const cultura = data.crops.map((c) => c.crop).join(' ou ')
  const local = data.municipality
    ? ` em ${data.municipality.name}, ${data.municipality.uf}`
    : ''

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-warning/40 bg-warning-subtle text-warning-strong flex items-start gap-2 rounded-lg border px-3.5 py-3 text-xs"
    >
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <p>
        <span className="font-medium">Fora da janela de plantio do ZARC.</span> Para{' '}
        {cultura}
        {local}, o zoneamento não indica plantio nesta data
        {indicados ? `; os meses indicados são ${indicados}` : ''}. Você pode agendar
        assim mesmo.
      </p>
    </div>
  )
}
