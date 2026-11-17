import type {
  AvaliacaoZarc,
  CulturaDaJanela,
  JanelaPlantio,
  RiscoZarc,
} from '@/api/tipos'

/** 36 riscos: os trechos [de, ate, risco] em decêndios de 1 a 36, o resto 0. */
export function decendios(trechos: readonly [number, number, RiscoZarc][]): RiscoZarc[] {
  const riscos = new Array<RiscoZarc>(36).fill(0)
  for (const [de, ate, risco] of trechos) {
    for (let d = de; d <= ate; d++) riscos[d - 1] = risco
  }
  return riscos
}

export const SOJA: CulturaDaJanela = {
  crop: 'Soja',
  safra: '2026/2027',
  ordinance: 'Port.398_de_11-11-2026',
  soilGroup: { code: 15, label: 'AD5' },
  cycles: [
    {
      cycleCode: 20,
      cycleLabel: 'Grupo I',
      decendios: decendios([
        [28, 30, 20],
        [31, 33, 30],
      ]),
    },
    { cycleCode: 21, cycleLabel: 'Grupo II', decendios: decendios([[29, 33, 40]]) },
  ],
}

export function janela(sobre: Partial<JanelaPlantio> = {}): JanelaPlantio {
  return {
    status: 'AVAILABLE',
    cropText: 'Soja',
    municipality: { ibgeCode: 3170206, name: 'Uberlândia', uf: 'MG' },
    soilSource: 'LAB_REPORT',
    crops: [SOJA],
    soilOptions: [
      { code: 13, label: 'AD3' },
      { code: 15, label: 'AD5' },
    ],
    profile: { management: 'SEQUEIRO', managementLevel: null, saved: false },
    ...sobre,
  }
}

export function avaliacao(sobre: Partial<AvaliacaoZarc> = {}): AvaliacaoZarc {
  return {
    status: 'IN_WINDOW',
    decendio: 32,
    riskPercent: 20,
    ordinance: 'Port.398_de_11-11-2026',
    safra: '2026/2027',
    cultivarCycleCode: 20,
    management: 'SEQUEIRO',
    managementLevel: 1,
    managementLevelAssumed: true,
    reason: null,
    ...sobre,
  }
}
