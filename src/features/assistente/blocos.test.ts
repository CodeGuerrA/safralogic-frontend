import { describe, expect, it } from 'vitest'
import { dividirEmBlocos } from './blocos'

describe('dividirEmBlocos', () => {
  it('mantém um texto sem linha em branco como um único bloco', () => {
    expect(dividirEmBlocos('só uma linha')).toEqual(['só uma linha'])
  })

  it('quebra em parágrafos separados por linha em branco', () => {
    expect(dividirEmBlocos('primeiro\npará\n\nsegundo')).toEqual(['primeiro\npará', 'segundo'])
  })

  it('ignora linhas em branco repetidas sem criar blocos vazios', () => {
    expect(dividirEmBlocos('a\n\n\n\nb')).toEqual(['a', 'b'])
  })

  it('não quebra numa linha em branco dentro de uma cerca de código', () => {
    const texto = 'antes\n\n```\nlinha1\n\nlinha2\n```\n\ndepois'
    expect(dividirEmBlocos(texto)).toEqual(['antes', '```\nlinha1\n\nlinha2\n```', 'depois'])
  })

  it('trata uma cerca ainda aberta (streaming em andamento) como bloco único', () => {
    const texto = 'texto\n\n```js\nconst x = 1\n\nconst y = 2'
    expect(dividirEmBlocos(texto)).toEqual(['texto', '```js\nconst x = 1\n\nconst y = 2'])
  })

  it('retorna lista vazia pra texto vazio', () => {
    expect(dividirEmBlocos('')).toEqual([])
  })
})
