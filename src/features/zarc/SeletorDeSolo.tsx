import type { JanelaPlantio } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const SOLO_DO_LAUDO = 'laudo'

interface SeletorDeSoloProps {
  readonly janela: JanelaPlantio
  readonly soloEscolhido: number | undefined
  readonly aoEscolherSolo: (codigo: number | undefined) => void
  readonly comRotulo?: boolean
}

/** Rótulo do solo no seletor: o grupo calculado do laudo aparece escrito, não só "do laudo". */
export function SeletorDeSolo({
  janela,
  soloEscolhido,
  aoEscolherSolo,
  comRotulo = true,
}: SeletorDeSoloProps) {
  const usado = janela.crops[0]?.soilGroup
  const valor =
    soloEscolhido !== undefined
      ? String(soloEscolhido)
      : janela.soilSource === 'LAB_REPORT'
        ? SOLO_DO_LAUDO
        : ''
  return (
    <div className="space-y-2">
      {comRotulo && <Label htmlFor="janela-solo">Grupo de solo</Label>}
      <Select
        value={valor}
        onValueChange={(novo) =>
          aoEscolherSolo(novo === SOLO_DO_LAUDO ? undefined : Number(novo))
        }
      >
        <SelectTrigger
          id="janela-solo"
          aria-label={comRotulo ? undefined : 'Grupo de solo'}
          className="w-full sm:max-w-xs"
        >
          <SelectValue placeholder="Escolha o grupo de solo" />
        </SelectTrigger>
        <SelectContent>
          {janela.soilSource === 'LAB_REPORT' && usado && (
            <SelectItem value={SOLO_DO_LAUDO}>Do laudo: {usado.label}</SelectItem>
          )}
          {soloEscolhido !== undefined && janela.soilSource === 'INFORMED' && (
            <SelectItem value={SOLO_DO_LAUDO}>Voltar ao do laudo</SelectItem>
          )}
          {janela.soilOptions.map((grupo) => (
            <SelectItem key={grupo.code} value={String(grupo.code)}>
              {grupo.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
