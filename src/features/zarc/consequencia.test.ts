import { describe, expect, it } from 'vitest'
import { avaliacao } from './fixtures'
import { consequenciaDaAvaliacao, textoDoNivelDeManejo } from './consequencia'

describe('consequenciaDaAvaliacao', () => {
  it('dentro da janela diz o risco', () => {
    expect(consequenciaDaAvaliacao(avaliacao({ riskPercent: 30 }))).toBe(
      'Dentro da janela do ZARC: risco de perda de 30%.',
    )
  })

  it('fora da janela avisa o que o produtor perde', () => {
    const texto = consequenciaDaAvaliacao(
      avaliacao({ status: 'OUT_OF_WINDOW', riskPercent: 0 }),
    )
    expect(texto).toContain('Proagro')
    expect(texto).toContain('crédito de custeio')
  })

  it('indisponível explica o motivo que o servidor mandou', () => {
    const texto = consequenciaDaAvaliacao(
      avaliacao({ status: 'UNAVAILABLE', reason: 'SOIL_DATA_MISSING' }),
    )
    expect(texto).toContain('grupo de solo')
  })

  it('indisponível sem motivo não quebra', () => {
    expect(
      consequenciaDaAvaliacao(avaliacao({ status: 'UNAVAILABLE', reason: null })),
    ).not.toBe('')
  })

  it('sem plano pede o grupo da cultivar', () => {
    expect(consequenciaDaAvaliacao(avaliacao({ status: 'PLAN_MISSING' }))).toBe(
      'Escolha o grupo da cultivar para conferir a data.',
    )
  })
})

describe('textoDoNivelDeManejo', () => {
  it('nível informado sai sem aviso', () => {
    expect(
      textoDoNivelDeManejo(
        avaliacao({ managementLevel: 3, managementLevelAssumed: false }),
      ),
    ).toBe('Nível 3')
  })

  it('nível assumido diz que foi assumido', () => {
    expect(
      textoDoNivelDeManejo(
        avaliacao({ managementLevel: 1, managementLevelAssumed: true }),
      ),
    ).toBe('Nível 1 (assumido: o talhão ainda não tem nível informado)')
  })
})
