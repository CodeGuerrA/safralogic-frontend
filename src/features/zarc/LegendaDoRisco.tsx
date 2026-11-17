import { AMOSTRA_DO_RISCO } from './estiloDoRisco'
import { LEGENDA_DO_RISCO } from './janela'

export function LegendaDoRisco({ comPlantio }: { readonly comPlantio: boolean }) {
  return (
    <ul
      className="text-meta text-muted-foreground flex flex-wrap gap-x-5 gap-y-2"
      aria-label="Legenda"
    >
      {LEGENDA_DO_RISCO.map(({ risco, texto }) => (
        <li key={risco} className="flex items-center gap-2">
          <span aria-hidden className={`rounded-sm ${AMOSTRA_DO_RISCO[risco]} size-4`} />
          {texto}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span aria-hidden className="bg-foreground size-2 rounded-full" />
        Hoje
      </li>
      {comPlantio && (
        <li className="flex items-center gap-2">
          <span aria-hidden className="bg-primary size-2 rotate-45" />
          Plantio agendado
        </li>
      )}
    </ul>
  )
}
