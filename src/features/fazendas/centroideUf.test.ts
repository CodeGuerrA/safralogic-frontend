import { describe, expect, it } from 'vitest'
import { resolverCentroInicial, ZOOM_POI } from './centroideUf'

describe('resolverCentroInicial', () => {
  it('prioriza a coordenada salva quando existe', () => {
    const resultado = resolverCentroInicial(-13.452134, -56.089201, 'MG')
    expect(resultado).toEqual({
      centro: [-13.452134, -56.089201],
      zoom: ZOOM_POI,
      temLocalizacao: true,
    })
  })

  it('cai no centroide da UF quando nao ha coordenada', () => {
    const resultado = resolverCentroInicial(null, null, 'MT')
    expect(resultado.centro).toEqual([-12.6819, -56.9211])
    expect(resultado.temLocalizacao).toBe(false)
  })

  it('cai no centro do Brasil quando nao ha UF reconhecida', () => {
    const resultado = resolverCentroInicial(null, null, null)
    expect(resultado.centro).toEqual([-14.235, -51.9253])
  })

  it('aceita UF em minusculas', () => {
    const resultado = resolverCentroInicial(null, null, 'mt')
    expect(resultado.centro).toEqual([-12.6819, -56.9211])
  })
})
