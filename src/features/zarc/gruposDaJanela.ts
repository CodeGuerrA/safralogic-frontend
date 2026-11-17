import type { JanelaPlantio } from '@/api/tipos'
import type { GrupoDaGrade } from './GradeDeDecendios'

/** Os grupos de cultivar que a pessoa pode escolher: um por cultura e ciclo; com várias culturas, o nome leva a cultura. */
export function gruposDaJanela(janela: JanelaPlantio): GrupoDaGrade[] {
  return janela.crops.flatMap((cultura) =>
    cultura.cycles.map((ciclo) => ({
      chave: `${cultura.crop}|${ciclo.cycleCode}`,
      nome:
        janela.crops.length > 1
          ? `${cultura.crop}, ${ciclo.cycleLabel}`
          : ciclo.cycleLabel,
      ciclo,
    })),
  )
}
