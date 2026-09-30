import { describe, expect, it } from 'vitest'
import type { CamadaAnalise } from '@/api/tipos'
import { origemDaLinha } from './leituraDoLaudo'
import { camposDaCamada, montarRevisao, situacaoDaCamada } from './revisao'

/** K impresso em mg/dm³ (78), gravado pelo backend em cmolc (78 / 391,0 = 0,1995). */
const camada: CamadaAnalise = {
  id: 10,
  rowIndex: 0,
  depthFromCm: 0,
  depthToCm: 20,
  calcium: 2.5,
  potassium: 0.1995,
  aluminum: 1.5,
  phWater: 5.4,
  consistencyStatus: 'OK',
  readings: [
    { field: 'POTASSIUM', value: 78, unit: 'MG_DM3' },
    { field: 'CALCIUM', value: 2.5, unit: 'CMOLC_DM3' },
    { field: 'ALUMINUM', value: 15, unit: 'MMOLC_DM3' },
  ],
  editedFields: [
    {
      field: 'ALUMINUM',
      originalValue: 15,
      originalReadingValue: 150,
      originalReadingUnit: 'MMOLC_DM3',
    },
  ],
}

const campo = (nome: string) => camposDaCamada(camada).find((c) => c.campo === nome)!

describe('camposDaCamada', () => {
  it('mostra o número como impresso e o gravado em cmolc como equivalente', () => {
    const k = campo('POTASSIUM')
    expect(k.atual).toEqual({ valor: 78, unidade: 'MG_DM3' })
    expect(k.comoImpresso).toBe(true)
    expect(k.equivalente).toBe(0.1995)
  })

  it('sem equivalente quando o laudo já imprime na canônica', () => {
    expect(campo('CALCIUM').equivalente).toBeNull()
  })

  it('o "lido" de um campo corrigido é o que a IA leu, na unidade do laudo', () => {
    expect(campo('ALUMINUM').lido).toEqual({ valor: 150, unidade: 'MMOLC_DM3' })
  })

  it('camada lida antes das leituras mostra o canônico, sem inventar unidade do laudo', () => {
    const antiga = camposDaCamada({
      ...camada,
      readings: undefined,
      editedFields: undefined,
    })
    const k = antiga.find((c) => c.campo === 'POTASSIUM')!
    expect(k.atual).toEqual({ valor: 0.1995, unidade: 'CMOLC_DM3' })
    expect(k.comoImpresso).toBe(false)
    expect(k.equivalente).toBeNull()
    expect(antiga.find((c) => c.campo === 'PH_WATER')!.atual).toEqual({
      valor: 5.4,
      unidade: null,
    })
  })
})

describe('montarRevisao', () => {
  const campos = camposDaCamada(camada)

  it('sem mudança não manda nada (confirmar a leitura como está)', () => {
    expect(
      montarRevisao(campos, {
        POTASSIUM: { texto: '78', unidade: 'MG_DM3' },
        PH_WATER: { texto: '5,40', unidade: null },
      }),
    ).toEqual({ tipo: 'pronto', valores: {}, unidades: {} })
  })

  it('manda o número digitado como texto com ponto, na unidade do laudo', () => {
    expect(
      montarRevisao(campos, { POTASSIUM: { texto: '7,8', unidade: 'MG_DM3' } }),
    ).toEqual({
      tipo: 'pronto',
      valores: { POTASSIUM: '7.8' },
      unidades: { POTASSIUM: 'MG_DM3' },
    })
  })

  /* A IA leu a unidade errada: trocar só a unidade é uma correção. */
  it('trocar só a unidade também é correção', () => {
    expect(
      montarRevisao(campos, { POTASSIUM: { texto: '78', unidade: 'MMOLC_DM3' } }),
    ).toEqual({
      tipo: 'pronto',
      valores: { POTASSIUM: '78' },
      unidades: { POTASSIUM: 'MMOLC_DM3' },
    })
  })

  it('em branco apaga o teor, sem unidade', () => {
    expect(
      montarRevisao(campos, { POTASSIUM: { texto: '', unidade: 'MG_DM3' } }),
    ).toEqual({
      tipo: 'pronto',
      valores: { POTASSIUM: null },
      unidades: {},
    })
  })

  it('pH vai sem unidade', () => {
    expect(montarRevisao(campos, { PH_WATER: { texto: '5,6', unidade: null } })).toEqual({
      tipo: 'pronto',
      valores: { PH_WATER: '5.6' },
      unidades: {},
    })
  })

  it('recusa texto que não é número e teor negativo, sem mandar nada', () => {
    const resultado = montarRevisao(campos, {
      POTASSIUM: { texto: '1.200,5', unidade: 'MG_DM3' },
      CALCIUM: { texto: '-1', unidade: 'CMOLC_DM3' },
    })
    expect(resultado.tipo).toBe('invalido')
    expect(resultado.tipo === 'invalido' && Object.keys(resultado.erros).sort()).toEqual([
      'CALCIUM',
      'POTASSIUM',
    ])
  })
})

describe('situacaoDaCamada', () => {
  it('divergência ou valor fora da faixa pedem atenção', () => {
    expect(situacaoDaCamada({ ...camada, consistencyStatus: 'DIVERGENT' })).toBe(
      'atencao',
    )
    expect(situacaoDaCamada({ ...camada, consistencyStatus: 'OUT_OF_RANGE' })).toBe(
      'atencao',
    )
    expect(situacaoDaCamada(camada)).toBe('confere')
    expect(situacaoDaCamada({ ...camada, consistencyStatus: undefined })).toBe(
      'sem-conferencia',
    )
  })
})

/* EXT-07: a MO mostra a unidade que o laudo imprime; antes a tela afirmava g/dm³ para todas. */
describe('unidade da MO e do P na revisão', () => {
  const unidadeDe = (camada: CamadaAnalise, campo: 'ORGANIC_MATTER' | 'PHOSPHORUS') =>
    camposDaCamada(camada).find((c) => c.campo === campo)!.descricao.rotuloCanonica

  it('MO na unidade impressa e P em mg/dm³ quando a leitura registrou', () => {
    const camada: CamadaAnalise = {
      id: 1,
      rowIndex: 0,
      organicMatter: 4.5,
      organicMatterUnit: 'PERCENT',
      phosphorus: 7.8,
      phosphorusMethod: 'MEHLICH_1',
    }
    expect(unidadeDe(camada, 'ORGANIC_MATTER')).toBe('%')
    expect(unidadeDe({ ...camada, organicMatterUnit: 'G_KG' }, 'ORGANIC_MATTER')).toBe(
      'g/kg',
    )
    expect(unidadeDe(camada, 'PHOSPHORUS')).toBe('mg/dm³')
  })

  it('camada lida antes da EXT-07 fica sem unidade, em vez de afirmar uma', () => {
    const antiga: CamadaAnalise = {
      id: 2,
      rowIndex: 0,
      organicMatter: 24,
      phosphorus: 8.6,
    }
    expect(unidadeDe(antiga, 'ORGANIC_MATTER')).toBe('')
    expect(unidadeDe(antiga, 'PHOSPHORUS')).toBe('')
  })
})

/* EXT-05: de onde, no PDF, veio a linha. */
describe('origemDaLinha', () => {
  it('diz a página e o rótulo da linha como impresso', () => {
    expect(
      origemDaLinha({ id: 1, rowIndex: 0, pageNumber: 1, sourceRowLabel: '0-20 cm' }),
    ).toBe('Página 1, linha "0-20 cm"')
    expect(origemDaLinha({ id: 2, rowIndex: 0, sourceRowLabel: '122913/19' })).toBe(
      'Linha "122913/19"',
    )
  })

  it('camada lida antes da EXT-05 não tem origem', () => {
    expect(origemDaLinha({ id: 3, rowIndex: 0 })).toBeNull()
  })
})
