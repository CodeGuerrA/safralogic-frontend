/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * Os links de confirmar e cancelar a troca de e-mail chegam com o token na URL. A página tira o token do
 * endereço (e o teste da LinkDeEmailPage confere), mas a primeira requisição de quem abre o link ainda o
 * carrega: com a política padrão do navegador ele poderia seguir no cabeçalho Referer para um recurso de
 * outro site. `no-referrer` no index.html corta isso para o app todo.
 */
describe('index.html', () => {
  it('manda no-referrer, para o token dos links de e-mail não vazar no cabeçalho Referer', () => {
    const html = readFileSync('index.html', 'utf8')

    expect(html).toMatch(/<meta\s+name="referrer"\s+content="no-referrer"\s*\/?>/)
  })
})
