import { describe, expect, it } from 'vitest'
import { obterInfoFerramenta } from './ferramentas'

describe('obterInfoFerramenta', () => {
  it('resolve uma ferramenta conhecida', () => {
    const info = obterInfoFerramenta('listFields')
    expect(info.nome).toBe('Listar Talhões')
    expect(info.textoCarregando).toBe('Buscando talhões…')
  })

  it('cai num fallback genérico com o próprio nome técnico quando a ferramenta é desconhecida', () => {
    const info = obterInfoFerramenta('ferramentaNovaDoBackend')
    expect(info.nome).toBe('ferramentaNovaDoBackend')
    expect(info.textoCarregando).toBe('Executando…')
  })
})
