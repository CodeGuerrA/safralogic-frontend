import { Pencil, Settings } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { CHAVES_DE_ICONE, FERRAMENTA_PADRAO, iconeDaFerramenta } from './ferramentas'

describe('iconeDaFerramenta', () => {
  it('resolve a chave do servidor para o ícone do lucide-react', () => {
    expect(iconeDaFerramenta('pencil')).toBe(Pencil)
  })

  it.each([undefined, '', 'chave-que-nao-existe'])('chave %j cai no ícone padrão', (chave) => {
    expect(iconeDaFerramenta(chave)).toBe(Settings)
  })

  it('o mapa tem as 26 chaves do catálogo mais o padrão settings', () => {
    expect(CHAVES_DE_ICONE).toHaveLength(27)
    expect(CHAVES_DE_ICONE).toContain('settings')
  })

  it('o texto padrão é em português, nunca um nome técnico', () => {
    expect(FERRAMENTA_PADRAO.rotulo).toBe('Consulta ao sistema')
    expect(FERRAMENTA_PADRAO.carregando).toBe('Consultando…')
  })
})
