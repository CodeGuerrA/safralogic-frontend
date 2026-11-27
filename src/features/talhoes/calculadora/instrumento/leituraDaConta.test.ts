import { describe, expect, it } from 'vitest'
import type { PassoCalculo } from '@/api/tipos'
import { legendaDasLetras, origensDoPasso, partesDaConta } from './leituraDaConta'

const passo = (label: string, formula: string, substitution = ''): PassoCalculo => ({
  label,
  formula,
  substitution,
})

const PASSOS: PassoCalculo[] = [
  passo('Soma de bases (SB)', 'SB = Ca + Mg + K', '2,5 + 1,2 + 0,3 = 4,00'),
  passo('CTC a pH 7,0 (T)', 'T = SB + (H+Al)', '4,00 + 6,0 = 10,00'),
  passo(
    'Saturação por bases atual (V1)',
    'V1 = 100 × SB / T',
    '100 × 4,00 / 10,00 = 40,0',
  ),
  passo('Fator do PRNT (f)', 'f = 100 / PRNT', '100 / 85 = 1,1765'),
  passo(
    'Necessidade de calagem (NC)',
    'NC = T × (V2 − V1) / 100 × f',
    '10,00 × (60 − 40,0) / 100 × 1,1765 = 2,3529 → 2,35',
  ),
  passo(
    'Total para a área',
    'Total = dose aplicada × área',
    '3,53 × 12,5 = 44,125 → 44,12',
  ),
]

describe('partesDaConta', () => {
  it('separa a conta do resultado', () => {
    expect(partesDaConta('2,5 + 1,2 + 0,3 = 4,00')).toEqual({
      conta: '2,5 + 1,2 + 0,3',
      resultado: '4,00',
      exato: null,
    })
  })

  /* "exato → arredondado": o arredondado vai para a coluna do resultado, o exato fica explicado. */
  it('arredondamento: o resultado é o arredondado e o exato fica à parte', () => {
    expect(partesDaConta('10,00 × (60 − 40,0) / 100 × 1,1765 = 2,3529 → 2,35')).toEqual({
      conta: '10,00 × (60 − 40,0) / 100 × 1,1765',
      resultado: '2,35',
      exato: '2,3529',
    })
  })

  it('passo sem conta (texto do manual) fica inteiro', () => {
    expect(partesDaConta('V1 (65,0) já alcança V2 (60): sem calagem')).toEqual({
      conta: 'V1 (65,0) já alcança V2 (60): sem calagem',
      resultado: null,
      exato: null,
    })
  })
})

describe('origensDoPasso', () => {
  /* Cada letra da fórmula diz de onde veio: de um passo anterior ou do que foi informado. */
  it('letra calculada antes aponta o passo; letra de entrada é informada', () => {
    expect(origensDoPasso(PASSOS[4]!, PASSOS.slice(0, 4))).toEqual([
      { simbolo: 'T', passo: 2 },
      { simbolo: 'V2', passo: null },
      { simbolo: 'V1', passo: 3 },
      { simbolo: 'f', passo: 4 },
    ])
  })

  it('H+Al é uma letra só, informada pelo laudo', () => {
    expect(origensDoPasso(PASSOS[1]!, PASSOS.slice(0, 1))).toEqual([
      { simbolo: 'SB', passo: 1 },
      { simbolo: 'H+Al', passo: null },
    ])
  })

  it('palavras da fórmula que não são letras de conta não viram origem', () => {
    expect(origensDoPasso(PASSOS[5]!, PASSOS.slice(0, 5))).toEqual([])
  })
})

describe('legendaDasLetras', () => {
  /* Só as letras que aparecem nesta conta, com o nome por extenso. */
  it('explica as letras usadas, calculadas e informadas', () => {
    const legenda = legendaDasLetras(PASSOS)

    expect(legenda).toContainEqual({ simbolo: 'SB', significado: 'Soma de bases' })
    expect(legenda).toContainEqual({ simbolo: 'T', significado: 'CTC a pH 7,0' })
    expect(legenda).toContainEqual({ simbolo: 'V2', significado: 'Saturação desejada' })
    expect(legenda).toContainEqual({ simbolo: 'PRNT', significado: 'PRNT do calcário' })
    expect(legenda).toContainEqual({ simbolo: 'H+Al', significado: 'Acidez potencial' })
    expect(legenda.map((l) => l.simbolo)).not.toContain('PF')
  })
})
