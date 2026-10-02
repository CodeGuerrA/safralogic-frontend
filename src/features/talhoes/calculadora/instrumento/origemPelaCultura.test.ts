import { describe, expect, it } from 'vitest'
import type { PadroesDaCultura } from '@/api/tipos'
import { origemPelaCultura } from './origemPelaCultura'

const SOJA_RS: PadroesDaCultura = {
  crop: 'SOYBEAN',
  cropLabel: 'Soja',
  liming: {
    targetPh: 'PH_6_0',
    source: 'Manual RS/SC, 2016, Tabela 5.1',
    note: 'Em rotação, o manual manda usar o pH de referência da cultura mais sensível (Tabela 5.1).',
  },
  gypsum: {
    cropCycleType: 'ANNUAL',
    cycleSource: 'Circular Técnica 32, Embrapa Cerrados, 2005',
    boletim100Crop: 'GENERAL',
    boletim100Source: 'Boletim 100, IAC, 2. ed., 1996, item 6.4',
  },
}

describe('origemPelaCultura', () => {
  it('valor igual ao da cultura mostra a cultura e a fonte', () => {
    expect(origemPelaCultura(SOJA_RS, 'targetPh', 'PH_6_0')).toEqual({
      tipo: 'cultura',
      texto: 'Pela cultura do talhão (Soja): Manual RS/SC, 2016, Tabela 5.1.',
      nota: 'Em rotação, o manual manda usar o pH de referência da cultura mais sensível (Tabela 5.1).',
    })
  })

  it('valor trocado pelo agrônomo diz o que a cultura indicava', () => {
    expect(origemPelaCultura(SOJA_RS, 'targetPh', 'PH_6_5')?.texto).toBe(
      'Você alterou: a cultura do talhão (Soja) pede pH 6,0 (Manual RS/SC, 2016, Tabela 5.1).',
    )
  })

  it('V2 compara o número digitado, com ou sem vírgula', () => {
    const cafeSp: PadroesDaCultura = {
      crop: 'COFFEE',
      cropLabel: 'Café',
      liming: { targetBaseSaturation: 50, source: 'Boletim 100, IAC, 2. ed., 1996' },
    }
    expect(origemPelaCultura(cafeSp, 'targetBaseSaturation', '50,0')?.tipo).toBe(
      'cultura',
    )
    expect(origemPelaCultura(cafeSp, 'targetBaseSaturation', '70')?.texto).toBe(
      'Você alterou: a cultura do talhão (Café) pede V2 50% (Boletim 100, IAC, 2. ed., 1996).',
    )
  })

  it('sem valor do manual, mostra o motivo', () => {
    const milhoGo: PadroesDaCultura = {
      crop: 'CORN',
      cropLabel: 'Milho',
      limingReason:
        'A Circular Técnica 33 (Embrapa Cerrados) afirma V 50% só para a soja.',
    }
    expect(origemPelaCultura(milhoGo, 'targetBaseSaturation', '')).toEqual({
      tipo: 'motivo',
      texto: 'A Circular Técnica 33 (Embrapa Cerrados) afirma V 50% só para a soja.',
    })
  })

  it('ciclo semiperene mostra o motivo do gesso', () => {
    const cana: PadroesDaCultura = {
      crop: 'SUGARCANE',
      cropLabel: 'Cana-de-açúcar',
      gypsum: {
        cycleReason: 'Cana-de-açúcar é semiperene.',
        boletim100Crop: 'SUGARCANE',
        boletim100Source: 'Boletim 100, IAC, 2. ed., 1996, item 6.4',
      },
    }
    expect(origemPelaCultura(cana, 'cropCycleType', '')?.texto).toBe(
      'Cana-de-açúcar é semiperene.',
    )
  })

  /* O alvo do SMP não se aplica no Cerrado: sem pH na resposta e sem motivo, nada a dizer. */
  it('alvo de outro método fica calado', () => {
    const sojaGo: PadroesDaCultura = {
      crop: 'SOYBEAN',
      cropLabel: 'Soja',
      liming: { targetBaseSaturation: 50, source: 'Circular Técnica 33' },
    }
    expect(origemPelaCultura(sojaGo, 'targetPh', '')).toBeNull()
    expect(origemPelaCultura(null, 'targetPh', '')).toBeNull()
  })
})
