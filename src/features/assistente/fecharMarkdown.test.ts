import { describe, expect, it } from 'vitest'
import { fecharBlocoAberto } from './fecharMarkdown'

describe('fecharBlocoAberto', () => {
  it('fecha o negrito que ainda não terminou', () => {
    expect(fecharBlocoAberto('A área é **negri')).toBe('A área é **negri**')
  })

  it('fecha o código em linha que ainda não terminou', () => {
    expect(fecharBlocoAberto('Use `kg/ha')).toBe('Use `kg/ha`')
  })

  it('mostra só o texto do link que ainda não fechou, sem o endereço pela metade', () => {
    const fechado = fecharBlocoAberto('Veja a [Embrapa](https://www.emb')
    expect(fechado).toBe('Veja a Embrapa')
    expect(fechado).not.toContain('](')
  })

  it('mantém o link que já fechou', () => {
    const texto = 'Veja a [Embrapa](https://www.embrapa.br) e a [Conab'
    expect(fecharBlocoAberto(texto)).toBe('Veja a [Embrapa](https://www.embrapa.br) e a Conab')
  })

  it('tira a imagem que ainda não tem o endereço completo', () => {
    expect(fecharBlocoAberto('Mapa ![talhão](https://x.com/a')).toBe('Mapa ')
  })

  it('não mexe no texto que já está completo', () => {
    expect(fecharBlocoAberto('Produtividade de **62 sc/ha** no talhão.')).toBe(
      'Produtividade de **62 sc/ha** no talhão.',
    )
  })
})
