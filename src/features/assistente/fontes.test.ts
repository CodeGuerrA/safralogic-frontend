import { describe, expect, it } from 'vitest'
import { blocosDeFontes, dominioDe, ehTituloDeFontes, listaSoDeLinks, nomeDaFonte } from './fontes'

describe('ehTituloDeFontes', () => {
  it.each([
    'Fontes',
    'Fonte',
    'fontes',
    'Fontes:',
    'Fontes consultadas',
    '**Fontes**',
    'Fontes e Referências',
    'FONTES E REFERÊNCIAS:',
    'Referências',
  ])(
    'reconhece "%s"',
    (texto) => expect(ehTituloDeFontes(texto)).toBe(true),
  )

  it.each([
    'Resumo',
    'Referências e fontes',
    'Afontes',
    'Fontenova',
    'Fonte de nitrogênio',
    'Fontes de potássio',
    'Fontes de renda da fazenda',
    '',
  ])(
    'não reconhece "%s"',
    (texto) => expect(ehTituloDeFontes(texto)).toBe(false),
  )
})

describe('blocosDeFontes', () => {
  it('marca a lista que vem depois do título Fontes, e só ela', () => {
    const blocos = [
      'Resumo de uma linha.',
      '## Produtividade',
      '- texto comum',
      '## Fontes',
      '- [Conab](https://www.conab.gov.br/x)\n- [Embrapa](https://embrapa.br)',
    ]
    expect(blocosDeFontes(blocos)).toEqual([false, false, false, false, true])
  })

  it('a seção termina no próximo título', () => {
    const blocos = ['## Fontes', '- [A](https://a.com)', '## Próximos passos', '- fazer']
    expect(blocosDeFontes(blocos)).toEqual([false, true, false, false])
  })

  it('aceita "Fontes e Referências", que o especialista agronômico usa', () => {
    expect(blocosDeFontes(['## Fontes e Referências', '- [Embrapa](https://embrapa.br)'])).toEqual([false, true])
  })

  it('só os títulos de nível 2 e 3 abrem a seção', () => {
    expect(blocosDeFontes(['# Fontes', '- [A](https://a.com)'])).toEqual([false, false])
    expect(blocosDeFontes(['#### Fontes', '- [A](https://a.com)'])).toEqual([false, false])
  })

  it('título de adubo (Fontes de potássio) não abre a seção de fontes', () => {
    expect(blocosDeFontes(['## Fontes de potássio', '- [Cloreto](https://a.com)'])).toEqual([false, false])
  })

  it('aceita título de nível 3', () => {
    expect(blocosDeFontes(['### Fonte', '- [A](https://a.com)'])).toEqual([false, true])
  })

  it('sem título de fontes, nenhum bloco é marcado', () => {
    expect(blocosDeFontes(['## Resumo', '- a', '- b'])).toEqual([false, false, false])
  })

  it('título com várias linhas não é título', () => {
    expect(blocosDeFontes(['## Fontes\nmais texto', '- a'])).toEqual([false, false])
  })
})

describe('dominioDe', () => {
  it('tira o www e devolve o domínio', () => {
    expect(dominioDe('https://www.embrapa.br/soja/cultivo?a=1')).toBe('embrapa.br')
  })

  it('devolve null para endereço que não é http(s) ou não é endereço', () => {
    expect(dominioDe('mailto:a@b.com')).toBeNull()
    expect(dominioDe('/relativo')).toBeNull()
    expect(dominioDe(undefined)).toBeNull()
  })
})

describe('nomeDaFonte', () => {
  it('usa o texto do link', () => {
    expect(nomeDaFonte('Embrapa Soja', 'https://embrapa.br')).toBe('Embrapa Soja')
  })

  it('quando o texto é a própria URL, mostra o domínio', () => {
    expect(nomeDaFonte('https://www.conab.gov.br/safras', 'https://www.conab.gov.br/safras')).toBe(
      'conab.gov.br',
    )
  })

  it('sem texto, cai no domínio', () => {
    expect(nomeDaFonte('  ', 'https://conab.gov.br')).toBe('conab.gov.br')
  })
})

describe('listaSoDeLinks', () => {
  it('é verdadeira quando todo item tem link', () => {
    expect(listaSoDeLinks('- [Conab](https://conab.gov.br)\n- [Embrapa](https://embrapa.br), 2024')).toBe(true)
    expect(listaSoDeLinks('1. https://conab.gov.br')).toBe(true)
  })

  it('é falsa se um item é texto puro', () => {
    expect(listaSoDeLinks('- [Conab](https://conab.gov.br)\n- Manual de adubação, 2023')).toBe(false)
  })

  it('é falsa para o que não é lista', () => {
    expect(listaSoDeLinks('Veja [Conab](https://conab.gov.br)')).toBe(false)
  })
})
