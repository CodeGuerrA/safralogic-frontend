import { describe, expect, it } from 'vitest'
import { descricaoDoMetodo, teclasDaRegiao } from './metodos'

describe('teclasDaRegiao', () => {
  it('MG indica os dois métodos, o padrão primeiro', () => {
    expect(
      teclasDaRegiao({
        limingMethod: 'LIMING_BASE_SATURATION',
        acceptedLimingMethods: [
          'LIMING_BASE_SATURATION',
          'LIMING_ALUMINUM_CALCIUM_MAGNESIUM',
        ],
      }),
    ).toEqual(['calagem', 'calagem-mg'])
  })

  it('sem a lista (backend antigo), usa o método padrão', () => {
    expect(teclasDaRegiao({ limingMethod: 'LIMING_SMP_INDEX' })).toEqual(['calagem-smp'])
  })

  it('região indefinida não sugere tecla', () => {
    expect(teclasDaRegiao({ limingMethod: null, acceptedLimingMethods: [] })).toEqual([])
    expect(teclasDaRegiao(undefined)).toEqual([])
  })
})

describe('descricaoDoMetodo', () => {
  it('juntaORotuloEADescricaoDoMetodo', () => {
    expect(descricaoDoMetodo('calagem')).toBe('Calagem V%: Saturação por bases')
    expect(descricaoDoMetodo('gessagem')).toBe('Gesso: Pelo teor de argila')
  })
})
