import { describe, expect, it } from 'vitest'
import { obterInfoFerramenta } from './ferramentas'

/** As ferramentas que o backend do assistente expõe hoje (os @Tool do módulo ai). */
const FERRAMENTAS_DO_BACKEND = [
  'consultarEspecialistaManejo',
  'consultarLegislacaoAgrofit',
  'createFarm',
  'createField',
  'createOperationByFieldName',
  'createProducer',
  'editVisit',
  'extractSoilAnalysisData',
  'getBaseContext',
  'getFarms',
  'getOperationLogs',
  'getSeasonResult',
  'getVisitLogs',
  'listFields',
  'listOperationsByFieldName',
  'listProducers',
  'listScheduledOperations',
  'listSoilAnalysesByField',
  'listVisitsByField',
  'rescheduleOperation',
  'searchAgroKnowledge',
  'searchPendingOperationsByField',
  'searchProdutosFormulados',
  'updateFarm',
  'updateField',
  'updateProducer',
]

describe('obterInfoFerramenta', () => {
  it('resolve uma ferramenta conhecida', () => {
    const info = obterInfoFerramenta('updateField')
    expect(info.nome).toBe('Edição de talhão')
    expect(info.textoCarregando).toBe('Preparando a edição do talhão…')
  })

  it.each(FERRAMENTAS_DO_BACKEND)('%s tem nome em português, nunca o nome técnico', (nome) => {
    expect(obterInfoFerramenta(nome).nome).not.toBe(nome)
  })

  it('ferramenta desconhecida cai num nome genérico, sem mostrar o nome técnico', () => {
    const info = obterInfoFerramenta('ferramentaNovaDoBackend')
    expect(info.nome).toBe('Consulta ao sistema')
    expect(info.textoCarregando).toBe('Consultando…')
  })
})
