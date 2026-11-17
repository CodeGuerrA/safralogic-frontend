import type { JanelaPlantio } from '@/api/tipos'

/** O que cada parte da janela de plantio recebe de `JanelaDePlantio`, que carrega e guarda o estado. */
export interface ContextoDaJanela {
  readonly talhaoId: number
  readonly janela: JanelaPlantio
  readonly soloEscolhido: number | undefined
  readonly aoEscolherSolo: (codigo: number | undefined) => void
  readonly fazendaId?: number
  readonly aoDefinirCultura?: () => void
  readonly safraAtivaId?: number
  readonly hoje: string
  readonly plantioAgendado: string | null
}
