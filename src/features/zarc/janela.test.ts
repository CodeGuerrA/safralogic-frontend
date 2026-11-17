import { describe, expect, it } from 'vitest'
import { decendios, janela, SOJA } from './fixtures'
import {
  faixasDoGrupo,
  foraDaJanela,
  melhorRiscoNaData,
  mesesIndicados,
  portariaEscrita,
  riscoDoCiclo,
  rotuloDoRisco,
  safraEscrita,
} from './janela'

describe('portariaEscrita', () => {
  it('escreve a portaria do MAPA como ela é citada', () => {
    expect(portariaEscrita('Port.398_de_11-11-2026')).toBe('Portaria 398, de 11/11/2026')
    expect(portariaEscrita('Port.07_de_29-02-2024')).toBe('Portaria 7, de 29/02/2024')
  })

  it('formato desconhecido aparece como veio', () => {
    expect(portariaEscrita('Portaria X')).toBe('Portaria X')
  })
})

describe('textos de risco e safra', () => {
  it('o risco sempre vem em texto', () => {
    expect(rotuloDoRisco(30)).toBe('risco de perda de 30%')
    expect(rotuloDoRisco(0)).toBe('sem indicação de plantio')
  })

  it('perene não tem safra de ano', () => {
    expect(safraEscrita('2026/2027')).toBe('safra 2026/2027')
    expect(safraEscrita('PERENE')).toBe('cultura perene')
  })
})

describe('melhorRiscoNaData', () => {
  it('é o menor risco entre os ciclos naquele decêndio', () => {
    // 2026-10-15 é o decêndio 29: grupo I tem 20%, grupo II tem 40%.
    expect(riscoDoCiclo(SOJA.cycles[0]!, 29)).toBe(20)
    expect(melhorRiscoNaData([SOJA], '2026-10-15')).toBe(20)
  })

  it('é 0 quando nenhum ciclo indica plantio', () => {
    expect(melhorRiscoNaData([SOJA], '2026-02-10')).toBe(0)
  })
})

describe('foraDaJanela', () => {
  it('fora quando nenhum ciclo indica a data', () => {
    expect(foraDaJanela(janela(), '2026-02-10')).toBe(true)
  })

  it('dentro quando algum ciclo indica a data', () => {
    expect(foraDaJanela(janela(), '2026-10-15')).toBe(false)
  })

  it('sem janela disponível não afirma nada, nem fora nem dentro', () => {
    expect(foraDaJanela(undefined, '2026-02-10')).toBe(false)
    expect(
      foraDaJanela(janela({ status: 'SOIL_DATA_MISSING', crops: [] }), '2026-02-10'),
    ).toBe(false)
    expect(
      foraDaJanela(janela({ status: 'SOIL_NOT_ZONABLE', crops: [] }), '2026-02-10'),
    ).toBe(false)
    expect(foraDaJanela(janela(), '')).toBe(false)
  })
})

describe('mesesIndicados', () => {
  it('junta meses seguidos em uma faixa', () => {
    // decêndios 28 a 33: outubro (28 a 30) e novembro (31 a 33) pelo grupo I, mais 29 a 33 pelo II
    expect(mesesIndicados([SOJA])).toBe('outubro a novembro')
  })

  it('separa faixas que não se tocam', () => {
    const duas = {
      ...SOJA,
      cycles: [
        {
          cycleCode: 20,
          cycleLabel: 'Grupo I',
          decendios: decendios([
            [1, 1, 20],
            [34, 35, 30],
          ]),
        },
      ],
    }
    expect(mesesIndicados([duas])).toBe('janeiro e dezembro')
  })
})

describe('faixasDoGrupo', () => {
  it('escreve cada faixa de risco e só diz "até" quando ela começa logo depois da anterior', () => {
    const cultura = SOJA.cycles
    // Grupo I: 20% de 1/out a 31/out, depois 30% de 1/nov a 30/nov, sem intervalo
    expect(faixasDoGrupo(cultura[0]!)).toBe('20% de 1/out a 31/out; 30% até 30/nov')
    expect(faixasDoGrupo(cultura[1]!)).toBe('40% de 11/out a 30/nov')
  })

  it('faixas separadas por um intervalo repetem o início', () => {
    const ciclo = {
      cycleCode: 1,
      cycleLabel: 'X',
      decendios: decendios([
        [2, 3, 20],
        [6, 6, 30],
      ]),
    }
    expect(faixasDoGrupo(ciclo)).toBe(
      '20% de 11/jan a 31/jan; 30% de 21/fev a fim de fev',
    )
  })

  it('sem nenhum decêndio indicado, diz que não há indicação', () => {
    expect(
      faixasDoGrupo({ cycleCode: 1, cycleLabel: 'X', decendios: decendios([]) }),
    ).toBe('Sem indicação de plantio')
  })
})
