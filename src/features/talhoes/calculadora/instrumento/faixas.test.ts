import { describe, expect, it } from 'vitest'
import type { FaixaPlausivel } from '@/api/tipos'
import { avisoAtipico, textoFaixa } from './faixas'

const POTASSIO: FaixaPlausivel = { attribute: 'POTASSIUM', minimum: '0', maximum: '3' }
const SMP: FaixaPlausivel = { attribute: 'SMP_INDEX', minimum: '3.0', maximum: '7.5' }

describe('textoFaixa', () => {
  it('faixa que começa em zero diz só o teto, em pt-BR', () => {
    expect(textoFaixa(POTASSIO)).toBe('plausível até 3')
    expect(textoFaixa({ ...POTASSIO, maximum: '0.5' })).toBe('plausível até 0,5')
  })

  it('faixa com piso diz os dois limites', () => {
    expect(textoFaixa(SMP)).toBe('plausível de 3,0 a 7,5')
  })

  it('sem faixa (endpoint fora do ar), não mostra nada', () => {
    expect(textoFaixa(undefined)).toBeUndefined()
  })
})

/*
 * K lido em mg/dm³ como se fosse cmolc/dm³ vira 117: o aviso aponta a unidade.
 * É aviso, não bloqueio — organossolos e solos sódicos passam de alguns limites.
 */
describe('avisoAtipico', () => {
  it('acima do teto aponta a unidade do laudo', () => {
    expect(avisoAtipico('117', POTASSIO, 'cmolc/dm³')).toBe(
      'Acima do plausível para solos (até 3 cmolc/dm³). Confira o valor e a unidade do laudo.',
    )
  })

  it('abaixo do piso pede para reler o valor', () => {
    expect(avisoAtipico('2,5', SMP)).toBe(
      'Abaixo do plausível para solos (mínimo 3,0). Confira o valor no laudo.',
    )
  })

  it('o próprio limite ainda é plausível, como no backend', () => {
    expect(avisoAtipico('3', POTASSIO)).toBeUndefined()
    expect(avisoAtipico('7,5', SMP)).toBeUndefined()
  })

  it('vazio, mal digitado ou sem faixa não gera aviso', () => {
    expect(avisoAtipico('', POTASSIO)).toBeUndefined()
    expect(avisoAtipico('1,2,3', POTASSIO)).toBeUndefined()
    expect(avisoAtipico('117', undefined)).toBeUndefined()
  })
})
