import type { Page } from '@playwright/test'
import type { Tela } from './telas'

function base64url(objeto: unknown) {
  return Buffer.from(JSON.stringify(objeto)).toString('base64url')
}

/** Mesmo formato do `sessaoFalsa()` do modo demo: só o payload importa. */
function tokenDemo() {
  const payload = {
    name: 'Guilherme Rubatto',
    email: 'rubatto@safralogic.dev',
    preferred_username: 'grubatto',
    sub: 'demo-1',
    exp: Math.floor(Date.now() / 1000) + 86_400,
    realm_access: { roles: ['AGRONOMO', 'offline_access'] },
  }
  return `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url(payload)}.demo`
}

/** Liga o modo demo antes do app carregar e, se a tela for logada, entra com a sessão falsa. */
export async function prepararSessao(page: Page, tela: Tela) {
  const chaves: Record<string, string> = { safraLogic_modo_demo: '1', ...tela.sessao }
  if (!tela.publica) {
    chaves.safraLogic_access_token = tokenDemo()
    chaves.safraLogic_refresh_token = 'demo-refresh'
  }
  await page.addInitScript((itens) => {
    for (const [chave, valor] of Object.entries(itens))
      sessionStorage.setItem(chave, valor)
  }, chaves)
}
